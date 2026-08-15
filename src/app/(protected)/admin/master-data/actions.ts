"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";

import { fail, ok, toFieldErrors, type ActionResult } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { assertAdmin } from "@/lib/session";
import { categorySchema, documentTypeSchema } from "@/lib/validations";

function revalidateMasterData() {
  revalidatePath("/admin/master-data");
  revalidatePath("/admin/dokumen");
  revalidatePath("/dashboard");
}

/** Menjalankan aksi admin dengan penanganan error yang seragam. */
async function withAdmin<T>(
  context: string,
  run: () => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    await assertAdmin();
  } catch (error) {
    return fail((error as Error).message);
  }

  try {
    return await run();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return fail("Nama tersebut sudah dipakai.", {
          name: "Nama tersebut sudah dipakai.",
        });
      }
      if (error.code === "P2025") {
        return fail("Data tidak ditemukan atau sudah dihapus.");
      }
      if (error.code === "P2003") {
        return fail(
          "Data tidak bisa dihapus karena masih dipakai oleh dokumen lain.",
        );
      }
    }
    console.error(`Gagal ${context}:`, error);
    return fail(`Terjadi kesalahan saat ${context}. Silakan coba lagi.`);
  }
}

// ---------------------------------------------------------------- Category

export async function createCategory(input: unknown): Promise<ActionResult> {
  return withAdmin("menambah kategori", async () => {
    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) {
      return fail("Periksa isian.", toFieldErrors(parsed.error.issues));
    }

    await prisma.category.create({ data: { name: parsed.data.name } });
    revalidateMasterData();
    return ok(undefined, "Kategori ditambahkan.");
  });
}

export async function updateCategory(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  return withAdmin("mengubah kategori", async () => {
    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) {
      return fail("Periksa isian.", toFieldErrors(parsed.error.issues));
    }

    await prisma.category.update({
      where: { id },
      data: { name: parsed.data.name },
    });
    revalidateMasterData();
    return ok(undefined, "Kategori diperbarui.");
  });
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  return withAdmin("menghapus kategori", async () => {
    // Menghapus kategori ikut menghapus jenis dokumennya (cascade), jadi
    // pastikan dulu tidak ada dokumen yang bergantung padanya.
    const documentCount = await prisma.document.count({
      where: { categoryId: id },
    });
    if (documentCount > 0) {
      return fail(
        `Kategori masih dipakai oleh ${documentCount} dokumen. Pindahkan atau hapus dokumen tersebut terlebih dahulu.`,
      );
    }

    await prisma.category.delete({ where: { id } });
    revalidateMasterData();
    return ok(undefined, "Kategori dihapus.");
  });
}

// ----------------------------------------------------------- DocumentType

export async function createDocumentType(
  input: unknown,
): Promise<ActionResult> {
  return withAdmin("menambah jenis dokumen", async () => {
    const parsed = documentTypeSchema.safeParse(input);
    if (!parsed.success) {
      return fail("Periksa isian.", toFieldErrors(parsed.error.issues));
    }

    await prisma.documentType.create({
      data: { name: parsed.data.name, categoryId: parsed.data.categoryId },
    });
    revalidateMasterData();
    return ok(undefined, "Jenis dokumen ditambahkan.");
  });
}

export async function updateDocumentType(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  return withAdmin("mengubah jenis dokumen", async () => {
    const parsed = documentTypeSchema.safeParse(input);
    if (!parsed.success) {
      return fail("Periksa isian.", toFieldErrors(parsed.error.issues));
    }

    // Memindahkan jenis dokumen ke kategori lain akan membuat dokumen yang
    // memakainya jadi tidak konsisten, jadi ikut perbarui dokumen terkait.
    await prisma.$transaction([
      prisma.documentType.update({
        where: { id },
        data: { name: parsed.data.name, categoryId: parsed.data.categoryId },
      }),
      prisma.document.updateMany({
        where: { documentTypeId: id },
        data: { categoryId: parsed.data.categoryId },
      }),
    ]);

    revalidateMasterData();
    return ok(undefined, "Jenis dokumen diperbarui.");
  });
}

export async function deleteDocumentType(id: string): Promise<ActionResult> {
  return withAdmin("menghapus jenis dokumen", async () => {
    const documentCount = await prisma.document.count({
      where: { documentTypeId: id },
    });
    if (documentCount > 0) {
      return fail(
        `Jenis dokumen masih dipakai oleh ${documentCount} dokumen. Pindahkan atau hapus dokumen tersebut terlebih dahulu.`,
      );
    }

    await prisma.documentType.delete({ where: { id } });
    revalidateMasterData();
    return ok(undefined, "Jenis dokumen dihapus.");
  });
}
