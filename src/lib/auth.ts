import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations";

if (!process.env.NEXTAUTH_SECRET) {
  throw new Error(
    "NEXTAUTH_SECRET belum diset. Salin .env.example menjadi .env lalu isi nilainya.",
  );
}

/**
 * Login memakai email + password yang dibuatkan administrator.
 *
 * Akun Google TIDAK dipakai untuk masuk. Unggahan ke Google Drive memakai satu
 * akun dinas yang diotorisasi terpisah (lihat src/lib/google-drive.ts),
 * sehingga pegawai tidak perlu punya akun Google sama sekali.
 */
export const authOptions: NextAuthOptions = {
  // Credentials provider mewajibkan strategy JWT (bukan database session).
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 jam kerja
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Akun Internal",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const email = parsed.data.email.trim().toLowerCase();
        const user = await prisma.user.findUnique({ where: { email } });

        // Selalu jalankan compare walau user tidak ada, supaya waktu respons
        // tidak membocorkan email mana yang terdaftar.
        const hash =
          user?.password ??
          "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin";
        const valid = await bcrypt.compare(parsed.data.password, hash);

        if (!user || !valid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        return token;
      }

      // Saat session di-refresh, ambil ulang role dari DB supaya perubahan
      // role atau penghapusan akun langsung berlaku tanpa menunggu logout.
      if (trigger === "update" || !token.role) {
        const fresh = await prisma.user.findUnique({
          where: { id: token.id ?? "" },
          select: { id: true, name: true, role: true },
        });
        if (fresh) {
          token.id = fresh.id;
          token.name = fresh.name;
          token.role = fresh.role;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
      }
      return session;
    },
  },
};
