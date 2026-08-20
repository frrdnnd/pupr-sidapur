import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { DocumentFilterBar } from "@/components/document-filter-bar";
import { DocumentTable } from "@/components/document-table";
import { EmptyState, PageHeader } from "@/components/ui";
import { getAllowedCategoryIds, isCategoryAllowed } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import {
  findCategoryBySlug,
  findDocuments,
  getFilterOptions,
} from "@/lib/queries";
import { requireUser } from "@/lib/session";

interface PageProps {
  params: Promise<{ kategori: string }>;
  searchParams: Promise<{
    q?: string;
    jenis?: string;
    tahun?: string;
    versi?: string;
  }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { kategori } = await params;
  const category = await findCategoryBySlug(kategori);
  return { title: category?.name ?? "Kategori" };
}

export default async function CategoryPage({
  params,
  searchParams,
}: PageProps) {
  const user = await requireUser();

  const { kategori } = await params;
  const category = await findCategoryBySlug(kategori);
  if (!category) notFound();

  // Kategori yang bukan haknya diperlakukan seolah tidak ada, supaya tidak
  // membocorkan kategori apa saja yang dimiliki bidang lain.
  const allowedCategoryIds = await getAllowedCategoryIds(user);
  if (!isCategoryAllowed(allowedCategoryIds, category.id)) notFound();

  const { q, jenis, tahun, versi } = await searchParams;
  const year = tahun && /^\d{4}$/.test(tahun) ? Number(tahun) : undefined;

  const [documentTypes, filterOptions, result] = await Promise.all([
    prisma.documentType.findMany({
      where: { categoryId: category.id },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    getFilterOptions(category.id),
    findDocuments({
      q,
      allowedCategoryIds,
      categoryId: category.id,
      documentTypeId: jenis || undefined,
      year,
      version: versi || undefined,
    }),
  ]);

  const hasActiveFilter = Boolean(q || jenis || tahun || versi);

  return (
    <div>
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
        <Link href="/dashboard" className="hover:text-brand-700 hover:underline">
          Beranda
        </Link>
        <span className="mx-2 text-slate-300">/</span>
        <span className="text-slate-700">{category.name}</span>
      </nav>

      <PageHeader
        title={category.name}
        description={`${result.total} dokumen${
          hasActiveFilter ? " sesuai filter" : ""
        } · ${documentTypes.length} jenis dokumen`}
      />

      <DocumentFilterBar
        action={`/dashboard/${kategori}`}
        documentTypes={documentTypes}
        years={filterOptions.years}
        versions={filterOptions.versions}
        values={{ q, jenis, tahun, versi }}
      />

      <div className="mt-6">
        {result.items.length ? (
          <DocumentTable documents={result.items} />
        ) : (
          <EmptyState
            title="Belum ada dokumen"
            description={
              hasActiveFilter
                ? "Tidak ada dokumen yang cocok dengan filter yang dipilih. Coba longgarkan filternya."
                : `Belum ada dokumen pada kategori ${category.name}.`
            }
            action={
              hasActiveFilter ? (
                <Link
                  href={`/dashboard/${kategori}`}
                  className="text-sm font-medium text-brand-700 hover:underline"
                >
                  Reset filter
                </Link>
              ) : null
            }
          />
        )}
      </div>
    </div>
  );
}
