import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/app/login/login-form";
import { auth } from "@/lib/session";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  // Sudah login? langsung ke dashboard.
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  const { callbackUrl } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-linear-to-br from-brand-800 via-brand-700 to-brand-900 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
            <span className="text-2xl font-bold tracking-tight text-accent-400">
              SD
            </span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            SIDAPUR
          </h1>
          <p className="mt-2 text-sm text-brand-100">
            Sistem Informasi Data PUPR-PKPP
          </p>
        </div>

        <div className="rounded-2xl bg-white p-8 shadow-xl">
          <h2 className="text-lg font-semibold text-slate-900">Masuk</h2>
          <p className="mt-1 mb-6 text-sm text-slate-500">
            Gunakan akun internal yang diberikan administrator.
          </p>

          <LoginForm callbackUrl={callbackUrl} />
        </div>

        <p className="mt-6 text-center text-xs text-brand-200">
          Aplikasi internal Dinas Pekerjaan Umum. Akses hanya untuk pegawai
          terdaftar.
        </p>
      </div>
    </main>
  );
}
