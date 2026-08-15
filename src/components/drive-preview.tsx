import type { DriveLinkInfo } from "@/lib/drive";

/**
 * Pratinjau berkas Google Drive lewat iframe `/preview`.
 *
 * Catatan: Drive hanya mau menampilkan berkas yang izin berbaginya minimal
 * "siapa saja yang memiliki link". Kalau berkas masih private, iframe akan
 * menampilkan halaman minta login dari Google — itu perilaku Drive, bukan
 * error aplikasi.
 */
export function DrivePreview({
  drive,
  title,
}: {
  drive: DriveLinkInfo;
  title: string;
}) {
  if (!drive.previewUrl) {
    return (
      <div className="flex aspect-4/3 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 text-center lg:aspect-16/10">
        <p className="text-sm font-medium text-slate-900">
          Pratinjau tidak tersedia
        </p>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          {drive.kind === "folder"
            ? "Link mengarah ke folder Google Drive, bukan satu berkas. Gunakan tombol di bawah untuk membukanya langsung di Drive."
            : "Format link tidak dikenali sebagai berkas Google Drive."}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900 shadow-sm">
      <iframe
        src={drive.previewUrl}
        title={`Pratinjau ${title}`}
        className="aspect-4/3 w-full lg:aspect-16/10"
        allow="autoplay"
        loading="lazy"
        // Drive preview butuh scripts + same-origin terhadap google.com.
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
      />
    </div>
  );
}
