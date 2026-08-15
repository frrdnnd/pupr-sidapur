"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";

import { fail, ok, toFieldErrors, type ActionResult } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { assertAdmin } from "@/lib/session";
import { documentSchema } from "@/lib/validations";

/** Menyegarkan halaman yang menampilkan daftar/detail dokumen. */
function revalidateDocumentPages(id?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/[kategori]", "page");
  revalidatePath("/admin/dokumen");
  if (id) revalidatePath(`/dashboard/dokumen/${id}`);
}

/**
 * Memastikan jenis dokumen yang dipilih benar-benar milik kategori yang
 * dipilih — kalau tidak, data jadi tidak konsisten.
 */
async function assertTypeBelongsToCategory(
  documentTypeId: string,
  categoryId: string,
): Promise<string | null> {
  const documentType = await prisma.documentType.findUnique({
    where: { id: documentTypeId },
    select: { categoryId: true },
  });

  if (!documentType) return "Jenis dokumen tidak ditemukan.";
  if (documentType.categoryId !== categoryId) {
    return "Jenis dokumen tidak termasuk dalam kategori yang dipilih.";
  }
  return null;
}

export async function createDocument(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  let user;
  try {
    user = await assertAdmin();
  } catch (error) {
    return fail((error as Error).message);
  }

  const parsed = documentSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "Periksa kembali isian form.",
      toFieldErrors(parsed.error.issues),
    );
  }

  const data = parsed.data;
  const mismatch = await assertTypeBelongsToCategory(
    data.documentTypeId,
    data.categoryId,
  );
  if (mismatch) return fail(mismatch, { documentTypeId: mismatch });

  try {
    const document = await prisma.document.create({
      data: {
        categoryId: data.categoryId,
        documentTypeId: data.documentTypeId,
        name: data.name,
        year: data.year,
        version: data.version,
        description: data.description?.trim() || null,
        driveLink: data.driveLink,
        uploadedById: user.id,
      },
      select: { id: true },
    });

    revalidateDocumentPages(document.id);
    return ok({ id: document.id }, "Dokumen berhasil ditambahkan.");
  } catch (error) {
    return fail(describePrismaError(error, "menambahkan dokumen"));
  }
}

export async function updateDocument(
  id: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    await assertAdmin();
  } catch (error) {
    return fail((error as Error).message);
  }

  const parsed = documentSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "Periksa kembali isian form.",
      toFieldErrors(parsed.error.issues),
    );
  }

  const data = parsed.data;
  const mismatch = await assertTypeBelongsToCategory(
    data.documentTypeId,
    data.categoryId,
  );
  if (mismatch) return fail(mismatch, { documentTypeId: mismatch });

  try {
    await prisma.document.update({
      where: { id },
      data: {
        categoryId: data.categoryId,
        documentTypeId: data.documentTypeId,
        name: data.name,
        year: data.year,
        version: data.version,
        description: data.description?.trim() || null,
        driveLink: data.driveLink,
        // uploadedById sengaja tidak diubah: tetap mencatat pengunggah asli.
      },
    });

    revalidateDocumentPages(id);
    return ok({ id }, "Perubahan tersimpan.");
  } catch (error) {
    return fail(describePrismaError(error, "menyimpan perubahan"));
  }
}

export async function deleteDocument(id: string): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (error) {
    return fail((error as Error).message);
  }

  try {
    await prisma.document.delete({ where: { id } });
    revalidateDocumentPages(id);
    return ok(undefined, "Dokumen berhasil dihapus.");
  } catch (error) {
    return fail(describePrismaError(error, "menghapus dokumen"));
  }
}

/** Menerjemahkan error Prisma menjadi pesan yang bisa dibaca pengguna. */
function describePrismaError(error: unknown, context: string): string {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") return "Data tidak ditemukan atau sudah dihapus.";
    if (error.code === "P2003") {
      return "Kategori atau jenis dokumen yang dipilih tidak valid.";
    }
  }
  console.error(`Gagal ${context}:`, error);
  return `Terjadi kesalahan saat ${context}. Silakan coba lagi.`;
}
