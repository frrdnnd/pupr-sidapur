import Link from "next/link";
import type { Metadata } from "next";

import { DocumentTable } from "@/components/document-table";
import { SearchBar } from "@/components/search-bar";
import { Alert, Card, EmptyState } from "@/components/ui";
import { getAllowedCategoryIds } from "@/lib/access";
import { findDocuments, getCategoriesOverview } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Beranda" };

const CATEGORY_ACCENTS: Record<string, string> = {
  Perencanaan: "from-brand-600 to-brand-800",
  Monev: "from-emerald-600 to-emerald-800",
  "Data Sektoral": "from-amber-500 to-amber-700",
};

const FALLBACK_ACCENT = "from-slate-600 to-slate-800";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; error?: string }>;
}) {
  const user = await requireUser();
  const { q, error } = await searchParams;
  const keyword = q?.trim() ?? "";

  // Staff hanya melihat kategori bidangnya; admin melihat semuanya.
  const allowedCategoryIds = await getAllowedCategoryIds(user);

  const [categories, searchResult] = await Promise.all([
    getCategoriesOverview(allowedCategoryIds),
    keyword
      ? findDocuments({ q: keyword, allowedCategoryIds }, { take: 50 })
      : null,
  ]);

  const totalDocuments = categories.reduce(
    (sum, category) => sum + category._count.documents,
    0,
  );

  return (
    <div className="space-y-8">
      {error === "forbidden" ? (
        <Alert>
          Halaman tersebut hanya dapat diakses oleh administrator.
        </Alert>
      ) : null}

      <section className="overflow-hidden rounded-2xl bg-linear-to-br from-brand-700 to-brand-900 px-6 py-8 text-white sm:px-10 sm:py-10">
        <p className="text-sm font-medium text-brand-200">
          Selamat datang, {user.name}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Sistem Informasi Data PUPR
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-100">
          Cari dokumen perencanaan, monitoring &amp; evaluasi, serta data
          sektoral dinas. Saat ini tersedia{" "}
          <strong className="font-semibold text-white">{totalDocuments}</strong>{" "}
          dokumen.
        </p>

        <div className="mt-6 max-w-2xl">
          <SearchBar
            action="/dashboard"
            defaultValue={keyword}
            placeholder="Cari nama dokumen atau tahun, misal: DPA 2024"
          />
        </div>
      </section>

      {keyword && searchResult ? (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-slate-900">
            Hasil pencarian &ldquo;{keyword}&rdquo;
            <span className="ml-2 text-sm font-normal text-slate-500">
              {searchResult.total} dokumen
            </span>
          </h2>
          {searchResult.items.length ? (
            <DocumentTable documents={searchResult.items} showCategory />
          ) : (
            <EmptyState
              title="Dokumen tidak ditemukan"
              description={`Tidak ada dokumen yang cocok dengan "${keyword}". Coba kata kunci lain atau telusuri lewat kategori di bawah.`}
            />
          )}
        </section>
      ) : null}

      <section>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          Kategori Dokumen
        </h2>

        {categories.length === 0 ? (
          <EmptyState
            title="Belum ada kategori"
            description="Administrator belum menambahkan kategori dokumen."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/dashboard/${category.slug}`}
                className="group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 rounded-xl"
              >
                <Card className="flex h-full flex-col overflow-hidden transition-shadow group-hover:shadow-md">
                  <div
                    className={`bg-linear-to-br px-5 py-5 text-white ${
                      CATEGORY_ACCENTS[category.name] ?? FALLBACK_ACCENT
                    }`}
                  >
                    <h3 className="text-lg font-semibold">{category.name}</h3>
                    <p className="mt-1 text-sm text-white/80">
                      {category._count.documents} dokumen ·{" "}
                      {category.documentTypes.length} jenis
                    </p>
                  </div>

                  <div className="flex-1 px-5 py-4">
                    {category.documentTypes.length === 0 ? (
                      <p className="text-sm text-slate-400">
                        Belum ada jenis dokumen.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {category.documentTypes.slice(0, 5).map((type) => (
                          <li
                            key={type.id}
                            className="flex items-baseline justify-between gap-3 text-sm"
                          >
                            <span className="truncate text-slate-600">
                              {type.name}
                            </span>
                            <span className="shrink-0 text-xs tabular-nums text-slate-400">
                              {type._count.documents}
                            </span>
                          </li>
                        ))}
                        {category.documentTypes.length > 5 ? (
                          <li className="pt-1 text-xs text-slate-400">
                            +{category.documentTypes.length - 5} jenis lainnya
                          </li>
                        ) : null}
                      </ul>
                    )}
                  </div>

                  <div className="border-t border-slate-100 px-5 py-3 text-sm font-medium text-brand-700 group-hover:text-brand-800">
                    Lihat dokumen →
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
