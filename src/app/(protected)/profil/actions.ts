"use server";

import bcrypt from "bcryptjs";

import { fail, ok, toFieldErrors, type ActionResult } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/session";
import { changePasswordSchema } from "@/lib/validations";

/** Mengganti password akun yang sedang login. */
export async function changeOwnPassword(
  input: unknown,
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) {
    return fail("Sesi Anda berakhir. Silakan login ulang.");
  }

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Periksa isian form.", toFieldErrors(parsed.error.issues));
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { password: true },
  });
  if (!user) return fail("Akun tidak ditemukan.");

  const valid = await bcrypt.compare(parsed.data.currentPassword, user.password);
  if (!valid) {
    return fail("Password saat ini salah.", {
      currentPassword: "Password saat ini salah.",
    });
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { password: await bcrypt.hash(parsed.data.newPassword, 12) },
  });

  return ok(undefined, "Password berhasil diubah.");
}
