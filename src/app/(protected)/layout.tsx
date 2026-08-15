import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/session";

/**
 * Layout untuk seluruh halaman yang membutuhkan login.
 * Middleware sudah menyaring di edge, `requireUser()` menjadi lapis kedua
 * sekaligus penyedia data user untuk header.
 */
export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return <AppShell user={user}>{children}</AppShell>;
}
