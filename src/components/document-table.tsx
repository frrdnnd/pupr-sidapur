import Link from "next/link";

import { DownloadButton } from "@/components/download-button";
import { Badge } from "@/components/ui";
import type { DocumentListItem } from "@/lib/queries";
import { formatDate } from "@/lib/utils";

/**
 * Tabel dokumen untuk sisi staff. Di layar kecil berubah menjadi kartu
 * agar tetap terbaca tanpa scroll horizontal.
 */
export function DocumentTable({
  documents,
  showCategory = false,
}: {
  documents: DocumentListItem[];
  showCategory?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* Tampilan tabel (≥ md) */}
      <table className="hidden w-full text-left text-sm md:table">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">
              Nama Dokumen
            </th>
            {showCategory ? (
              <th scope="col" className="px-4 py-3 font-semibold">
                Kategori
              </th>
            ) : null}
            <th scope="col" className="px-4 py-3 font-semibold">
              Jenis
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Tahun
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Versi
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Tanggal Upload
            </th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">
              Berkas
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {documents.map((document) => (
            <tr key={document.id} className="transition-colors hover:bg-slate-50">
              <td className="px-4 py-3">
                <Link
                  href={`/dashboard/dokumen/${document.id}`}
                  className="font-medium text-brand-700 hover:text-brand-900 hover:underline"
                >
                  {document.name}
                </Link>
              </td>
              {showCategory ? (
                <td className="px-4 py-3 text-slate-600">
                  {document.category.name}
                </td>
              ) : null}
              <td className="px-4 py-3 text-slate-600">
                {document.documentType.name}
              </td>
              <td className="px-4 py-3 tabular-nums text-slate-600">
                {document.year}
              </td>
              <td className="px-4 py-3">
                <Badge tone="slate">{document.version}</Badge>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                {formatDate(document.createdAt)}
              </td>
              <td className="px-4 py-3 text-right">
                <DownloadButton
                  documentId={document.id}
                  hasFile={Boolean(document.driveFileId)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Tampilan kartu (< md) */}
      <ul className="divide-y divide-slate-100 md:hidden">
        {documents.map((document) => (
          <li key={document.id} className="px-4 py-3">
            <Link
              href={`/dashboard/dokumen/${document.id}`}
              className="block transition-colors hover:opacity-80"
            >
              <p className="font-medium text-brand-700">{document.name}</p>
              <p className="mt-1 text-xs text-slate-500">
                {showCategory ? `${document.category.name} · ` : ""}
                {document.documentType.name}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <Badge tone="brand">{document.year}</Badge>
                <Badge tone="slate">{document.version}</Badge>
                <span>Diunggah {formatDate(document.createdAt)}</span>
              </div>
            </Link>
            <div className="mt-2.5 border-t border-slate-100 pt-2.5">
              <DownloadButton
                documentId={document.id}
                hasFile={Boolean(document.driveFileId)}
                label="Unduh berkas"
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
