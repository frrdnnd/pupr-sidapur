import Link from "next/link";
import type { Metadata } from "next";

import { DeleteDocumentButton } from "@/app/(protected)/admin/dokumen/delete-document-button";
import { DownloadButton } from "@/components/download-button";
import { Badge, Card, EmptyState, inputClass, LinkButton, PageHeader, buttonClass } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { findDocuments } from "@/lib/queries";
import { requireAdmin } from "@/lib/session";
import { formatDate, slugify } from "@/lib/utils";

export const metadata: Metadata = { title: "Kelola Dokumen" };

const PAGE_SIZE = 20;

export default async function AdminDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    kategori?: string;
    tahun?: string;
    page?: string;
  }>;
}) {
  await requireAdmin();

  const { q, kategori, tahun, page } = await searchParams;
  const currentPage = Math.max(1, Number(page) || 1);
  const year = tahun && /^\d{4}$/.test(tahun) ? Number(tahun) : undefined;

  const [categories, result] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    findDocuments(
      { q, categoryId: kategori || undefined, year },
      { skip: (currentPage - 1) * PAGE_SIZE, take: PAGE_SIZE },
    ),
  ]);

  const totalPages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const hasFilter = Boolean(q || kategori || tahun);

  return (
    <div>
      <PageHeader
        title="Kelola Dokumen"
        description={`${result.total} dokumen terdaftar`}
        action={
          <LinkButton href="/admin/dokumen/tambah">+ Tambah Dokumen</LinkButton>
        }
      />

      <Card className="mb-6 p-4">
        <form
          method="get"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]"
        >
          <div>
            <label
              htmlFor="admin-q"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Cari
            </label>
            <input
              id="admin-q"
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Nama dokumen, jenis, keterangan…"
              className={inputClass()}
            />
          </div>

          <div>
            <label
              htmlFor="admin-kategori"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Kategori
            </label>
            <select
              id="admin-kategori"
              name="kategori"
              defaultValue={kategori ?? ""}
              className={inputClass()}
            >
              <option value="">Semua kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-tahun"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Tahun
            </label>
            <input
              id="admin-tahun"
              type="number"
              name="tahun"
              defaultValue={tahun ?? ""}
              placeholder="2024"
              className={inputClass()}
            />
          </div>

          <div className="flex items-end gap-2">
            <button type="submit" className={buttonClass("primary")}>
              Filter
            </button>
            {hasFilter ? (
              <Link href="/admin/dokumen" className={buttonClass("secondary")}>
                Reset
              </Link>
            ) : null}
          </div>
        </form>
      </Card>

      {result.items.length === 0 ? (
        <EmptyState
          title={hasFilter ? "Tidak ada hasil" : "Belum ada dokumen"}
          description={
            hasFilter
              ? "Tidak ada dokumen yang cocok dengan filter."
              : "Mulai dengan menambahkan dokumen pertama."
          }
          action={
            hasFilter ? (
              <Link
                href="/admin/dokumen"
                className="text-sm font-medium text-brand-700 hover:underline"
              >
                Reset filter
              </Link>
            ) : (
              <LinkButton href="/admin/dokumen/tambah">
                + Tambah Dokumen
              </LinkButton>
            )
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-3xl text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Nama
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Kategori / Jenis
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Tahun
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Versi
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Upload
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.items.map((document) => (
                <tr key={document.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/dokumen/${document.id}`}
                      className="font-medium text-brand-700 hover:underline"
                    >
                      {document.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <span className="block text-xs text-slate-400">
                      {document.category.name}
                    </span>
                    {document.documentType.name}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-600">
                    {document.year}
                  </td>
                  <td className="px-4 py-3">
                    <Badge>{document.version}</Badge>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                    {formatDate(document.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3">
                      <DownloadButton
                        documentId={document.id}
                        hasFile={Boolean(document.driveFileId)}
                      />
                      <Link
                        href={`/dashboard/${slugify(document.category.name)}`}
                        className="text-sm font-medium text-slate-500 hover:text-slate-700 hover:underline"
                      >
                        Kategori
                      </Link>
                      <Link
                        href={`/admin/dokumen/${document.id}/edit`}
                        className="text-sm font-medium text-brand-700 hover:underline"
                      >
                        Edit
                      </Link>
                      <DeleteDocumentButton
                        id={document.id}
                        name={document.name}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 ? (
        <nav
          aria-label="Navigasi halaman"
          className="mt-6 flex items-center justify-between text-sm"
        >
          <p className="text-slate-500">
            Halaman {currentPage} dari {totalPages}
          </p>
          <div className="flex gap-2">
            {currentPage > 1 ? (
              <Link
                href={buildPageUrl({ q, kategori, tahun }, currentPage - 1)}
                className={buttonClass("secondary")}
              >
                ← Sebelumnya
              </Link>
            ) : null}
            {currentPage < totalPages ? (
              <Link
                href={buildPageUrl({ q, kategori, tahun }, currentPage + 1)}
                className={buttonClass("secondary")}
              >
                Berikutnya →
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </div>
  );
}

function buildPageUrl(
  filters: Record<string, string | undefined>,
  page: number,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  params.set("page", String(page));
  return `/admin/dokumen?${params.toString()}`;
}
