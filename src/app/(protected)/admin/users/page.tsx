import type { Metadata } from "next";

import { UserManager } from "@/app/(protected)/admin/users/user-manager";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Kelola Pengguna" };

export default async function UsersPage() {
  const currentUser = await requireAdmin();

  const [users, categories] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ role: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        categories: { select: { id: true, name: true }, orderBy: { name: "asc" } },
        _count: { select: { documents: true } },
      },
    }),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Kelola Pengguna"
        description="Semua akun adalah pegawai internal. Seluruh pegawai dapat mencari, melihat, dan mengunduh semua dokumen. Akses sebuah akun staff dapat dipersempit ke bidang tertentu bila diperlukan."
      />

      <UserManager
        users={users}
        categories={categories}
        currentUserId={currentUser.id}
      />
    </div>
  );
}
