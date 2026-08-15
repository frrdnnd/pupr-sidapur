"use client";

import { SessionProvider } from "next-auth/react";

/**
 * SessionProvider harus berupa Client Component. Dibungkus di sini supaya
 * root layout tetap bisa menjadi Server Component.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
