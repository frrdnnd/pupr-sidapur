import type { Metadata } from "next";

import { UserManager } from "@/app/(protected)/admin/users/user-manager";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Kelola Pengguna" };

export default async function UsersPage() {
  const currentUser = await requireAdmin();

  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { documents: true } },
    },
  });

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Kelola Pengguna"
        description="Semua akun adalah pegawai internal. Admin dapat mengelola dokumen dan master data; Staff hanya dapat mencari, melihat, dan mengunduh."
      />

      <UserManager users={users} currentUserId={currentUser.id} />
    </div>
  );
}
