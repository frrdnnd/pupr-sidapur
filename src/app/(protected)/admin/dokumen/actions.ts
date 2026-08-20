"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";

import { fail, ok, toFieldErrors, type ActionResult } from "@/lib/action-result";
import {
  deleteDriveFile,
  ensureCategoryFolder,
  GoogleDriveError,
  isDriveConfigured,
  moveDriveFile,
  uploadDocumentFile,
  validateDriveFile,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { assertAdmin } from "@/lib/session";
import { documentFormSchema } from "@/lib/validations";

/** Menyegarkan halaman yang menampilkan daftar/detail dokumen. */
function revalidateDocumentPages(id?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/[kategori]", "page");
  revalidatePath("/admin/dokumen");
  if (id) revalidatePath(`/dashboard/dokumen/${id}`);
}

/**
 * Memastikan jenis dokumen yang dipilih benar-benar milik kategori yang
 * dipilih, sekaligus mengambil data kategori untuk keperluan folder Drive.
 */
type DriveCategory = { id: string; name: string; driveFolderId: string | null };
type ResolvedCategory =
  | { ok: true; category: DriveCategory }
  | { ok: false; error: string };

async function resolveCategory(
  documentTypeId: string,
  categoryId: string,
): Promise<ResolvedCategory> {
  const [documentType, category] = await Promise.all([
    prisma.documentType.findUnique({
      where: { id: documentTypeId },
      select: { categoryId: true },
    }),
    prisma.category.findUnique({
      where: { id: categoryId },
      select: { id: true, name: true, driveFolderId: true },
    }),
  ]);

  if (!category) return { ok: false, error: "Kategori tidak ditemukan." };
  if (!documentType) return { ok: false, error: "Jenis dokumen tidak ditemukan." };
  if (documentType.categoryId !== categoryId) {
    return {
      ok: false,
      error: "Jenis dokumen tidak termasuk dalam kategori yang dipilih.",
    };
  }
  return { ok: true, category };
}

export async function createDocument(
  input: unknown,
  file: File,
): Promise<ActionResult<{ id: string }>> {
  let user;
  try {
    user = await assertAdmin();
  } catch (error) {
    return fail((error as Error).message);
  }

  if (!isDriveConfigured()) {
    return fail(
      "Google Drive belum dikonfigurasi. Hubungi pengelola aplikasi untuk menjalankan `npm run drive:auth`.",
    );
  }

  const parsed = documentFormSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Periksa kembali isian form.", toFieldErrors(parsed.error.issues));
  }

  const data = parsed.data;
  const fileError = validateDriveFile(file);
  if (fileError) return fail(fileError, { file: fileError });

  const resolved = await resolveCategory(data.documentTypeId, data.categoryId);
  if (!resolved.ok) {
    return fail(resolved.error, { documentTypeId: resolved.error });
  }

  let uploadedFileId: string | null = null;
  try {
    const folderId = await ensureCategoryFolder(resolved.category);
    const uploaded = await uploadDocumentFile(file, folderId);
    uploadedFileId = uploaded.id;

    const document = await prisma.document.create({
      data: {
        categoryId: data.categoryId,
        documentTypeId: data.documentTypeId,
        name: data.name,
        year: data.year,
        version: data.version,
        description: data.description?.trim() || null,
        driveLink: uploaded.webViewLink,
        driveFileId: uploaded.id,
        driveMimeType: uploaded.mimeType,
        uploadedById: user.id,
      },
      select: { id: true },
    });

    revalidateDocumentPages(document.id);
    return ok({ id: document.id }, "Dokumen berhasil ditambahkan.");
  } catch (error) {
    // Berkas sudah terlanjur naik ke Drive tapi pencatatannya gagal —
    // hapus lagi supaya tidak meninggalkan berkas yatim.
    if (uploadedFileId) await deleteDriveFile(uploadedFileId);
    return fail(describeError(error, "menambahkan dokumen"));
  }
}

export async function updateDocument(
  id: string,
  input: unknown,
  file?: File,
): Promise<ActionResult<{ id: string }>> {
  try {
    await assertAdmin();
  } catch (error) {
    return fail((error as Error).message);
  }

  const parsed = documentFormSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Periksa kembali isian form.", toFieldErrors(parsed.error.issues));
  }

  const data = parsed.data;
  const replacingFile = Boolean(file && file.size > 0);

  if (replacingFile) {
    const fileError = validateDriveFile(file!);
    if (fileError) return fail(fileError, { file: fileError });
    if (!isDriveConfigured()) {
      return fail("Google Drive belum dikonfigurasi, berkas tidak bisa diganti.");
    }
  }

  const resolved = await resolveCategory(data.documentTypeId, data.categoryId);
  if (!resolved.ok) {
    return fail(resolved.error, { documentTypeId: resolved.error });
  }

  const existing = await prisma.document.findUnique({
    where: { id },
    select: { driveFileId: true, categoryId: true },
  });
  if (!existing) return fail("Dokumen tidak ditemukan atau sudah dihapus.");

  let uploadedFileId: string | null = null;
  try {
    let driveFields:
      | { driveLink: string; driveFileId: string; driveMimeType: string }
      | undefined;

    if (replacingFile) {
      const folderId = await ensureCategoryFolder(resolved.category);
      const uploaded = await uploadDocumentFile(file!, folderId);
      uploadedFileId = uploaded.id;
      driveFields = {
        driveLink: uploaded.webViewLink,
        driveFileId: uploaded.id,
        driveMimeType: uploaded.mimeType,
      };
    } else if (existing.categoryId !== data.categoryId && existing.driveFileId) {
      // Kategori berpindah: ikut pindahkan berkasnya ke folder yang sesuai.
      const folderId = await ensureCategoryFolder(resolved.category);
      await moveDriveFile(existing.driveFileId, folderId);
    }

    await prisma.document.update({
      where: { id },
      data: {
        categoryId: data.categoryId,
        documentTypeId: data.documentTypeId,
        name: data.name,
        year: data.year,
        version: data.version,
        description: data.description?.trim() || null,
        ...(driveFields ?? {}),
        // uploadedById sengaja tidak diubah: tetap mencatat pengunggah asli.
      },
    });

    // Berkas lama baru dihapus setelah pencatatan berhasil.
    if (replacingFile && existing.driveFileId) {
      await deleteDriveFile(existing.driveFileId);
    }

    revalidateDocumentPages(id);
    return ok({ id }, "Perubahan tersimpan.");
  } catch (error) {
    if (uploadedFileId) await deleteDriveFile(uploadedFileId);
    return fail(describeError(error, "menyimpan perubahan"));
  }
}

export async function deleteDocument(id: string): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (error) {
    return fail((error as Error).message);
  }

  try {
    const existing = await prisma.document.findUnique({
      where: { id },
      select: { driveFileId: true },
    });

    await prisma.document.delete({ where: { id } });

    // Berkas di Drive ikut dihapus supaya tidak menumpuk tanpa catatan.
    if (existing?.driveFileId) await deleteDriveFile(existing.driveFileId);

    revalidateDocumentPages(id);
    return ok(undefined, "Dokumen berhasil dihapus beserta berkasnya di Drive.");
  } catch (error) {
    return fail(describeError(error, "menghapus dokumen"));
  }
}

/** Menerjemahkan error menjadi pesan yang bisa dibaca pengguna. */
function describeError(error: unknown, context: string): string {
  if (error instanceof GoogleDriveError) return error.message;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") return "Data tidak ditemukan atau sudah dihapus.";
    if (error.code === "P2003") {
      return "Kategori atau jenis dokumen yang dipilih tidak valid.";
    }
  }
  console.error(`Gagal ${context}:`, error);
  return `Terjadi kesalahan saat ${context}. Silakan coba lagi.`;
}
