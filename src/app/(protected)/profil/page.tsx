import type { Metadata } from "next";

import { ChangePasswordForm } from "@/app/(protected)/profil/change-password-form";
import { Badge, Card, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const sessionUser = await requireUser();

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: sessionUser.id },
    select: { name: true, email: true, role: true, createdAt: true },
  });

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Profil Saya"
        description="Informasi akun dan penggantian password."
      />

      <Card className="mb-6 p-6">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Nama</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{user.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Email</dt>
            <dd className="mt-0.5 font-medium break-words text-slate-900">
              {user.email}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Role</dt>
            <dd className="mt-1">
              <Badge tone={user.role === "ADMIN" ? "amber" : "slate"}>
                {user.role === "ADMIN" ? "Administrator" : "Staff"}
              </Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Terdaftar sejak</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {formatDate(user.createdAt)}
            </dd>
          </div>
        </dl>
      </Card>

      <Card className="p-6">
        <h2 className="mb-1 text-base font-semibold text-slate-900">
          Ubah Password
        </h2>
        <p className="mb-5 text-sm text-slate-500">
          Wajib dilakukan saat pertama kali login menggunakan password bawaan
          dari administrator.
        </p>
        <ChangePasswordForm />
      </Card>
    </div>
  );
}
