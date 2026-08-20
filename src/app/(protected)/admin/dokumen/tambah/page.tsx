import type { Metadata } from "next";

import { DocumentForm } from "@/components/document-form";
import { EmptyState, LinkButton, PageHeader } from "@/components/ui";
import { isDriveConfigured } from "@/lib/google-drive";
import { getCategoryTree } from "@/lib/queries";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Tambah Dokumen" };

export default async function AddDocumentPage() {
  await requireAdmin();
  const categories = await getCategoryTree();

  const hasDocumentType = categories.some((c) => c.documentTypes.length > 0);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Tambah Dokumen"
        description="Tanggal upload akan terisi otomatis saat dokumen disimpan."
      />

      {hasDocumentType ? (
        <DocumentForm categories={categories} driveReady={isDriveConfigured()} />
      ) : (
        <EmptyState
          title="Master data belum siap"
          description="Belum ada jenis dokumen yang bisa dipilih. Tambahkan kategori dan jenis dokumen terlebih dahulu di halaman Master Data."
          action={<LinkButton href="/admin/master-data">Ke Master Data</LinkButton>}
        />
      )}
    </div>
  );
}
