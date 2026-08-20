import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { DrivePreview } from "@/components/drive-preview";
import { Badge, Card, LinkButton, PageHeader } from "@/components/ui";
import { getAllowedCategoryIds, isCategoryAllowed } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { formatDateTime, slugify } from "@/lib/utils";

interface PageProps {
  params: Promise<{ id: string }>;
}

async function getDocument(id: string) {
  return prisma.document.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true } },
      documentType: { select: { id: true, name: true } },
      uploadedBy: { select: { name: true, email: true } },
    },
  });
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const document = await getDocument(id);
  return { title: document?.name ?? "Dokumen" };
}

export default async function DocumentDetailPage({ params }: PageProps) {
  const user = await requireUser();

  const { id } = await params;
  const document = await getDocument(id);
  if (!document) notFound();

  const allowedCategoryIds = await getAllowedCategoryIds(user);
  if (!isCategoryAllowed(allowedCategoryIds, document.category.id)) notFound();

  const categorySlug = slugify(document.category.name);
  // Berkas tidak diambil langsung dari Google Drive oleh peramban — semuanya
  // lewat endpoint aplikasi yang memeriksa hak akses lebih dulu.
  const fileUrl = `/api/dokumen/${document.id}/file`;

  return (
    <div>
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
        <Link href="/dashboard" className="hover:text-brand-700 hover:underline">
          Beranda
        </Link>
        <span className="mx-2 text-slate-300">/</span>
        <Link
          href={`/dashboard/${categorySlug}`}
          className="hover:text-brand-700 hover:underline"
        >
          {document.category.name}
        </Link>
        <span className="mx-2 text-slate-300">/</span>
        <span className="text-slate-700">{document.name}</span>
      </nav>

      <PageHeader
        title={document.name}
        description={`${document.documentType.name} · Tahun ${document.year} · Versi ${document.version}`}
        action={
          user.role === "ADMIN" ? (
            <LinkButton href={`/admin/dokumen/${document.id}/edit`} variant="secondary">
              Edit dokumen
            </LinkButton>
          ) : null
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          <DrivePreview
            fileUrl={fileUrl}
            mimeType={document.driveMimeType}
            title={document.name}
            hasFile={Boolean(document.driveFileId)}
          />

          <div className="flex flex-wrap gap-3">
            <a
              href={`${fileUrl}?mode=download`}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 0 0-1.09-1.03l-2.955 3.129V2.75Z" />
                <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
              </svg>
              Unduh berkas
            </a>

            {user.role === "ADMIN" ? (
              <a
                href={document.driveLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Buka di Google Drive
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M11 3a1 1 0 1 0 0 2h2.586l-6.293 6.293a1 1 0 1 0 1.414 1.414L15 6.414V9a1 1 0 1 0 2 0V4a1 1 0 0 0-1-1h-5Z" />
                  <path d="M5 5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-3a1 1 0 1 0-2 0v3H5V7h3a1 1 0 0 0 0-2H5Z" />
                </svg>
              </a>
            ) : null}
          </div>

          <p className="text-xs text-slate-500">
            Berkas disimpan privat di Google Drive dinas dan hanya dapat dibuka
            lewat aplikasi ini oleh pegawai yang berhak.
          </p>
        </div>

        <aside className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-4 text-sm font-semibold tracking-wide text-slate-500 uppercase">
              Metadata
            </h2>
            <dl className="space-y-3.5 text-sm">
              <Meta label="Nama dokumen" value={document.name} />
              <Meta label="Kategori" value={document.category.name} />
              <Meta label="Jenis dokumen" value={document.documentType.name} />
              <Meta label="Tahun" value={String(document.year)} />
              <div>
                <dt className="text-xs text-slate-500">Versi</dt>
                <dd className="mt-1">
                  <Badge tone="brand">{document.version}</Badge>
                </dd>
              </div>
              <Meta
                label="Tanggal upload"
                value={formatDateTime(document.createdAt)}
              />
              <Meta
                label="Terakhir diperbarui"
                value={formatDateTime(document.updatedAt)}
              />
              <Meta
                label="Diunggah oleh"
                value={document.uploadedBy.name}
                hint={document.uploadedBy.email}
              />
            </dl>
          </Card>

          {document.description ? (
            <Card className="p-5">
              <h2 className="mb-3 text-sm font-semibold tracking-wide text-slate-500 uppercase">
                Keterangan
              </h2>
              <p className="text-sm whitespace-pre-wrap text-slate-700">
                {document.description}
              </p>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function Meta({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium break-words text-slate-900">{value}</dd>
      {hint ? <dd className="text-xs text-slate-500">{hint}</dd> : null}
    </div>
  );
}
