import { cn } from "@/lib/utils";

/**
 * Tautan unduh berkas dokumen.
 *
 * Menunjuk ke endpoint aplikasi, bukan ke Google Drive langsung, sehingga
 * hak akses tetap diperiksa sebelum berkas dikirim.
 */
export function DownloadButton({
  documentId,
  hasFile,
  label = "Unduh",
  className,
}: {
  documentId: string;
  hasFile: boolean;
  label?: string;
  className?: string;
}) {
  if (!hasFile) {
    return (
      <span
        className={cn("text-xs text-slate-400", className)}
        title="Dokumen ini belum memiliki berkas"
      >
        —
      </span>
    );
  }

  return (
    <a
      href={`/api/dokumen/${documentId}/file?mode=download`}
      // `download` saja tidak cukup untuk lintas-route; nama berkas diatur
      // server lewat header Content-Disposition.
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 transition-colors hover:text-brand-900 hover:underline",
        className,
      )}
      title="Unduh berkas dokumen ini"
    >
      <svg
        className="h-4 w-4 shrink-0"
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 0 0-1.09-1.03l-2.955 3.129V2.75Z" />
        <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
      </svg>
      {label}
    </a>
  );
}
