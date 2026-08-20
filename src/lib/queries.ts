import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

/** Query bersama yang dipakai halaman dashboard, list, dan admin. */

export interface DocumentFilters {
  /** Kata kunci: dicocokkan ke nama dokumen, keterangan, atau tahun. */
  q?: string;
  /**
   * Kategori yang boleh dilihat pengguna. `null`/undefined berarti tanpa
   * batas (ADMIN); array kosong berarti tidak boleh melihat apa pun.
   */
  allowedCategoryIds?: string[] | null;
  categoryId?: string;
  documentTypeId?: string;
  year?: number;
  version?: string;
}

/**
 * Menyusun klausa WHERE Prisma dari filter yang aktif.
 * Pencarian tidak case-sensitive dan angka murni juga dicocokkan ke tahun.
 */
export function buildDocumentWhere(
  filters: DocumentFilters,
): Prisma.DocumentWhereInput {
  const conditions: Prisma.DocumentWhereInput[] = [];

  const keyword = filters.q?.trim();
  if (keyword) {
    const or: Prisma.DocumentWhereInput[] = [
      { name: { contains: keyword, mode: "insensitive" } },
      { description: { contains: keyword, mode: "insensitive" } },
      { version: { contains: keyword, mode: "insensitive" } },
      { documentType: { name: { contains: keyword, mode: "insensitive" } } },
    ];

    // "2024" -> juga cocokkan ke kolom tahun.
    if (/^\d{4}$/.test(keyword)) {
      or.push({ year: Number(keyword) });
    }

    conditions.push({ OR: or });
  }

  // Pembatasan per bidang selalu diterapkan lebih dulu, terlepas dari
  // filter apa pun yang dikirim pengguna lewat URL.
  if (Array.isArray(filters.allowedCategoryIds)) {
    conditions.push({ categoryId: { in: filters.allowedCategoryIds } });
  }

  if (filters.categoryId) conditions.push({ categoryId: filters.categoryId });
  if (filters.documentTypeId) {
    conditions.push({ documentTypeId: filters.documentTypeId });
  }
  if (typeof filters.year === "number" && Number.isFinite(filters.year)) {
    conditions.push({ year: filters.year });
  }
  if (filters.version) conditions.push({ version: filters.version });

  return conditions.length ? { AND: conditions } : {};
}

export const documentListSelect = {
  id: true,
  name: true,
  year: true,
  version: true,
  createdAt: true,
  // Dipakai untuk menentukan apakah tombol unduh perlu ditampilkan.
  driveFileId: true,
  category: { select: { id: true, name: true } },
  documentType: { select: { id: true, name: true } },
} satisfies Prisma.DocumentSelect;

export type DocumentListItem = Prisma.DocumentGetPayload<{
  select: typeof documentListSelect;
}>;

export async function findDocuments(
  filters: DocumentFilters,
  options: { skip?: number; take?: number } = {},
) {
  const where = buildDocumentWhere(filters);

  const [items, total] = await Promise.all([
    prisma.document.findMany({
      where,
      select: documentListSelect,
      orderBy: [{ year: "desc" }, { createdAt: "desc" }],
      skip: options.skip,
      take: options.take,
    }),
    prisma.document.count({ where }),
  ]);

  return { items, total };
}

/** Kategori beserta jumlah dokumen dan daftar jenis dokumennya. */
export async function getCategoriesOverview(
  allowedCategoryIds?: string[] | null,
) {
  const categories = await prisma.category.findMany({
    where: Array.isArray(allowedCategoryIds)
      ? { id: { in: allowedCategoryIds } }
      : {},
    orderBy: { name: "asc" },
    include: {
      documentTypes: {
        orderBy: { name: "asc" },
        select: { id: true, name: true, _count: { select: { documents: true } } },
      },
      _count: { select: { documents: true } },
    },
  });

  return categories.map((category) => ({
    ...category,
    slug: slugify(category.name),
  }));
}

/**
 * Mencari kategori berdasarkan slug URL. Slug diturunkan dari nama, jadi
 * pencocokan dilakukan di aplikasi. Menerima id mentah sebagai fallback.
 */
export async function findCategoryBySlug(slug: string) {
  const normalized = slugify(decodeURIComponent(slug));

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    categories.find((category) => slugify(category.name) === normalized) ??
    categories.find((category) => category.id === slug) ??
    null
  );
}

/** Daftar tahun & versi unik untuk mengisi dropdown filter. */
export async function getFilterOptions(categoryId?: string) {
  const where = categoryId ? { categoryId } : {};

  const [years, versions] = await Promise.all([
    prisma.document.findMany({
      where,
      distinct: ["year"],
      select: { year: true },
      orderBy: { year: "desc" },
    }),
    prisma.document.findMany({
      where,
      distinct: ["version"],
      select: { version: true },
      orderBy: { version: "asc" },
    }),
  ]);

  return {
    years: years.map((row) => row.year),
    versions: versions.map((row) => row.version),
  };
}

/** Semua kategori + jenis dokumennya, untuk dropdown dependent di form. */
export async function getCategoryTree() {
  return prisma.category.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      documentTypes: {
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      },
    },
  });
}

export type CategoryTree = Awaited<ReturnType<typeof getCategoryTree>>;
