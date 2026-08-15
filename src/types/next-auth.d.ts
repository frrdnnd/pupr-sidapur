import type { Role } from "@prisma/client";
import type { DefaultSession } from "next-auth";

// Menambahkan `id` dan `role` ke objek session/JWT bawaan NextAuth.
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    role: Role;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
  }
}
