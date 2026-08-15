import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

/**
 * Proxy (dahulu bernama `middleware` sebelum Next.js 16).
 *
 * Seluruh aplikasi berada di balik autentikasi — tidak ada halaman publik
 * selain /login. Route /admin/* hanya boleh diakses role ADMIN.
 */
export default withAuth(
  function middleware(req) {
    const { token } = req.nextauth;
    const { pathname } = req.nextUrl;

    if (pathname.startsWith("/admin") && token?.role !== "ADMIN") {
      const url = req.nextUrl.clone();
      url.pathname = "/dashboard";
      url.search = "?error=forbidden";
      return NextResponse.redirect(url);
    }

    return NextResponse.next();
  },
  {
    pages: { signIn: "/login" },
    callbacks: {
      // Cukup cek keberadaan token di sini; pengecekan role dilakukan di atas
      // agar user yang sudah login diarahkan ke dashboard, bukan ke /login.
      authorized: ({ token }) => Boolean(token),
    },
  },
);

export const config = {
  matcher: [
    /*
     * Lindungi semua route KECUALI:
     *  - /login
     *  - /api/auth/*        (endpoint NextAuth itu sendiri)
     *  - aset statis Next.js dan file publik
     */
    "/((?!login|api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
