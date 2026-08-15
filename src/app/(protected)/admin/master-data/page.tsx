import type { Metadata } from "next";

import { MasterDataManager } from "@/app/(protected)/admin/master-data/master-data-manager";
import { Alert, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Master Data" };

export default async function MasterDataPage() {
  await requireAdmin();

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { documents: true } },
      documentTypes: {
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          categoryId: true,
          _count: { select: { documents: true } },
        },
      },
    },
  });

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Master Data"
        description="Kelola kategori dan jenis dokumen tanpa perlu mengubah kode aplikasi."
      />

      <div className="mb-6">
        <Alert tone="info">
          Kategori atau jenis dokumen yang masih dipakai dokumen tidak dapat
          dihapus. Pindahkan dokumennya terlebih dahulu.
        </Alert>
      </div>

      <MasterDataManager categories={categories} />
    </div>
  );
}
