import Link from "next/link";

import { buttonClass, Card, inputClass } from "@/components/ui";

/**
 * Filter dokumen per kategori. Sengaja memakai form GET (bukan state client)
 * supaya kombinasi filter tercermin di URL dan bisa dibagikan antar staff.
 */
export function DocumentFilterBar({
  action,
  documentTypes,
  years,
  versions,
  values,
}: {
  action: string;
  documentTypes: Array<{ id: string; name: string }>;
  years: number[];
  versions: string[];
  values: {
    q?: string;
    jenis?: string;
    tahun?: string;
    versi?: string;
  };
}) {
  const hasActiveFilter = Boolean(
    values.q || values.jenis || values.tahun || values.versi,
  );

  return (
    <Card className="p-4">
      <form
        action={action}
        method="get"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]"
      >
        <div>
          <label
            htmlFor="filter-q"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Nama dokumen
          </label>
          <input
            id="filter-q"
            type="search"
            name="q"
            defaultValue={values.q ?? ""}
            placeholder="Cari nama dokumen…"
            className={inputClass()}
          />
        </div>

        <div>
          <label
            htmlFor="filter-jenis"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Jenis dokumen
          </label>
          <select
            id="filter-jenis"
            name="jenis"
            defaultValue={values.jenis ?? ""}
            className={inputClass()}
          >
            <option value="">Semua jenis</option>
            {documentTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-tahun"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Tahun
          </label>
          <select
            id="filter-tahun"
            name="tahun"
            defaultValue={values.tahun ?? ""}
            className={inputClass()}
          >
            <option value="">Semua tahun</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-versi"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Versi
          </label>
          <select
            id="filter-versi"
            name="versi"
            defaultValue={values.versi ?? ""}
            className={inputClass()}
          >
            <option value="">Semua versi</option>
            {versions.map((version) => (
              <option key={version} value={version}>
                {version}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end gap-2">
          <button type="submit" className={buttonClass("primary")}>
            Terapkan
          </button>
          {hasActiveFilter ? (
            <Link href={action} className={buttonClass("secondary")}>
              Reset
            </Link>
          ) : null}
        </div>
      </form>
    </Card>
  );
}
