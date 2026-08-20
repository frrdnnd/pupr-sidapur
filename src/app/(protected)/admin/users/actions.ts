"use server";

import { revalidatePath } from "next/cache";
import { Prisma, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

import { fail, ok, toFieldErrors, type ActionResult } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { assertAdmin } from "@/lib/session";
import {
  createUserSchema,
  resetPasswordSchema,
  userCategoriesSchema,
} from "@/lib/validations";

const BCRYPT_ROUNDS = 12;

export async function createUser(input: unknown): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (error) {
    return fail((error as Error).message);
  }

  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Periksa isian form.", toFieldErrors(parsed.error.issues));
  }

  const { name, email, password, role, categoryIds } = parsed.data;

  try {
    await prisma.user.create({
      data: {
        name,
        email,
        password: await bcrypt.hash(password, BCRYPT_ROUNDS),
        role: role as Role,
        // Admin melihat semua kategori, jadi relasinya hanya diisi untuk staff.
        categories:
          role === Role.STAFF && categoryIds.length
            ? { connect: categoryIds.map((id) => ({ id })) }
            : undefined,
      },
    });

    revalidatePath("/admin/users");
    return ok(undefined, `Akun ${email} berhasil dibuat.`);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return fail("Email tersebut sudah terdaftar.", {
        email: "Email tersebut sudah terdaftar.",
      });
    }
    console.error("Gagal membuat user:", error);
    return fail("Terjadi kesalahan saat membuat akun. Silakan coba lagi.");
  }
}

export async function resetUserPassword(
  input: unknown,
): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (error) {
    return fail((error as Error).message);
  }

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Periksa isian form.", toFieldErrors(parsed.error.issues));
  }

  try {
    await prisma.user.update({
      where: { id: parsed.data.userId },
      data: {
        password: await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS),
      },
    });

    revalidatePath("/admin/users");
    return ok(
      undefined,
      "Password berhasil direset. Sampaikan password baru ke pengguna dan minta segera menggantinya.",
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return fail("Pengguna tidak ditemukan.");
    }
    console.error("Gagal reset password:", error);
    return fail("Terjadi kesalahan saat reset password.");
  }
}

/** Menetapkan kategori/bidang mana saja yang boleh diakses seorang staff. */
export async function setUserCategories(input: unknown): Promise<ActionResult> {
  try {
    await assertAdmin();
  } catch (error) {
    return fail((error as Error).message);
  }

  const parsed = userCategoriesSchema.safeParse(input);
  if (!parsed.success) return fail("Data tidak valid.");

  try {
    await prisma.user.update({
      where: { id: parsed.data.userId },
      data: {
        categories: { set: parsed.data.categoryIds.map((id) => ({ id })) },
      },
    });
    revalidatePath("/admin/users");
    revalidatePath("/dashboard");
    return ok(undefined, "Hak akses bidang diperbarui.");
  } catch (error) {
    console.error("Gagal mengubah hak akses kategori:", error);
    return fail("Terjadi kesalahan saat mengubah hak akses.");
  }
}

export async function changeUserRole(
  userId: string,
  role: Role,
): Promise<ActionResult> {
  let admin;
  try {
    admin = await assertAdmin();
  } catch (error) {
    return fail((error as Error).message);
  }

  if (userId === admin.id) {
    return fail("Anda tidak bisa mengubah role akun Anda sendiri.");
  }

  // Selalu sisakan minimal satu admin agar sistem tidak terkunci.
  if (role === Role.STAFF) {
    const adminCount = await prisma.user.count({ where: { role: Role.ADMIN } });
    if (adminCount <= 1) {
      return fail("Minimal harus ada satu akun admin di sistem.");
    }
  }

  try {
    await prisma.user.update({ where: { id: userId }, data: { role } });
    revalidatePath("/admin/users");
    return ok(undefined, "Role pengguna diperbarui.");
  } catch (error) {
    console.error("Gagal mengubah role:", error);
    return fail("Terjadi kesalahan saat mengubah role.");
  }
}

export async function deleteUser(userId: string): Promise<ActionResult> {
  let admin;
  try {
    admin = await assertAdmin();
  } catch (error) {
    return fail((error as Error).message);
  }

  if (userId === admin.id) {
    return fail("Anda tidak bisa menghapus akun Anda sendiri.");
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, _count: { select: { documents: true } } },
  });

  if (!target) return fail("Pengguna tidak ditemukan.");

  if (target._count.documents > 0) {
    return fail(
      `Akun ini tercatat sebagai pengunggah ${target._count.documents} dokumen sehingga tidak bisa dihapus. Ubah rolenya menjadi Staff bila akses perlu dicabut.`,
    );
  }

  if (target.role === Role.ADMIN) {
    const adminCount = await prisma.user.count({ where: { role: Role.ADMIN } });
    if (adminCount <= 1) {
      return fail("Minimal harus ada satu akun admin di sistem.");
    }
  }

  try {
    await prisma.user.delete({ where: { id: userId } });
    revalidatePath("/admin/users");
    return ok(undefined, "Akun dihapus.");
  } catch (error) {
    console.error("Gagal menghapus user:", error);
    return fail("Terjadi kesalahan saat menghapus akun.");
  }
}
