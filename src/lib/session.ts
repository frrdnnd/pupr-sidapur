import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import type { Session } from "next-auth";

import { authOptions } from "@/lib/auth";

/**
 * Helper autentikasi untuk Server Component & Server Action.
 *
 * Middleware sudah memblokir request yang tidak login, tapi pengecekan di
 * layer server tetap wajib: server action bisa dipanggil langsung dan tidak
 * boleh mengandalkan middleware sebagai satu-satunya penjaga.
 */

export function auth() {
  return getServerSession(authOptions);
}

/** Memastikan ada user login, kalau tidak lempar ke /login. */
export async function requireUser(): Promise<Session["user"]> {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return session.user;
}

/** Memastikan user login DAN ber-role ADMIN. */
export async function requireAdmin(): Promise<Session["user"]> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard?error=forbidden");
  return user;
}

/**
 * Versi untuk server action: melempar Error alih-alih redirect, supaya
 * bisa ditangkap dan dikembalikan sebagai pesan error ke form.
 */
export async function assertAdmin(): Promise<Session["user"]> {
  const session = await auth();
  if (!session?.user) throw new Error("Sesi Anda berakhir. Silakan login ulang.");
  if (session.user.role !== "ADMIN") {
    throw new Error("Aksi ini hanya untuk admin.");
  }
  return session.user;
}
