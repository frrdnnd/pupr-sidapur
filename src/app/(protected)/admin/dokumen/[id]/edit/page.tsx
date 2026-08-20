import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { DocumentForm } from "@/components/document-form";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { isDriveConfigured } from "@/lib/google-drive";
import { getCategoryTree } from "@/lib/queries";
import { requireAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/utils";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = { title: "Edit Dokumen" };

export default async function EditDocumentPage({ params }: PageProps) {
  await requireAdmin();

  const { id } = await params;
  const [document, categories] = await Promise.all([
    prisma.document.findUnique({
      where: { id },
      include: { uploadedBy: { select: { name: true } } },
    }),
    getCategoryTree(),
  ]);

  if (!document) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Edit Dokumen"
        description={`Diunggah oleh ${document.uploadedBy.name} pada ${formatDateTime(document.createdAt)}`}
        action={
          <Link
            href={`/dashboard/dokumen/${document.id}`}
            className="text-sm font-medium text-brand-700 hover:underline"
          >
            Lihat halaman detail
          </Link>
        }
      />

      <DocumentForm
        categories={categories}
        driveReady={isDriveConfigured()}
        document={{
          id: document.id,
          categoryId: document.categoryId,
          documentTypeId: document.documentTypeId,
          name: document.name,
          year: document.year,
          version: document.version,
          description: document.description ?? "",
          driveLink: document.driveLink,
        }}
      />
    </div>
  );
}
