import Link from "next/link";

import { NavLinks, UserMenu } from "@/components/app-nav";
import type { Session } from "next-auth";

/**
 * Kerangka halaman untuk seluruh area yang butuh login:
 * header + navigasi + area konten.
 */
export function AppShell({
  user,
  children,
}: {
  user: Session["user"];
  children: React.ReactNode;
}) {
  const isAdmin = user.role === "ADMIN";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-brand-800 bg-brand-700 text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/dashboard" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-sm font-bold text-accent-400 ring-1 ring-white/20">
              SD
            </span>
            <span className="hidden sm:block">
              <span className="block text-base leading-tight font-bold tracking-tight">
                SIDAPUR
              </span>
              <span className="block text-[11px] leading-tight text-brand-200">
                Sistem Informasi Data PUPR-PKPP
              </span>
            </span>
          </Link>

          <div className="ml-auto">
            <UserMenu
              name={user.name ?? "Pengguna"}
              email={user.email ?? ""}
              role={user.role}
            />
          </div>
        </div>

        <nav className="border-t border-white/10 bg-brand-800/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <NavLinks isAdmin={isAdmin} />
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          SIDAPUR — aplikasi internal Dinas Pekerjaan Umum dan Penataan Ruang.
          Dilarang menyebarkan dokumen tanpa izin.
        </div>
      </footer>
    </div>
  );
}
