/**
 * Pratinjau berkas dokumen.
 *
 * Berkas di Google Drive sengaja dibiarkan privat, jadi peramban tidak
 * mengambilnya langsung dari Drive. Sumber iframe di bawah menunjuk ke
 * endpoint aplikasi (`/api/dokumen/[id]/file`) yang memeriksa login dan hak
 * akses kategori lebih dulu, baru menyalurkan isinya.
 *
 * PDF, gambar, dan teks bisa ditampilkan langsung oleh peramban. Jenis lain
 * seperti Word atau Excel tidak punya penampil bawaan, jadi ditawarkan unduh.
 */
export function DrivePreview({
  fileUrl,
  mimeType,
  title,
  hasFile,
}: {
  fileUrl: string;
  mimeType: string | null;
  title: string;
  hasFile: boolean;
}) {
  if (!hasFile) {
    return (
      <PreviewFallback
        heading="Berkas belum tersedia"
        body="Dokumen ini belum memiliki berkas di Google Drive. Minta administrator mengunggah ulang berkasnya."
      />
    );
  }

  const previewable =
    mimeType === "application/pdf" ||
    (mimeType?.startsWith("image/") ?? false) ||
    (mimeType?.startsWith("text/plain") ?? false);

  if (!previewable) {
    return (
      <PreviewFallback
        heading="Pratinjau tidak tersedia untuk jenis berkas ini"
        body="Berkas Word, Excel, dan sejenisnya tidak dapat ditampilkan langsung oleh peramban. Gunakan tombol Unduh di bawah untuk membukanya."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900 shadow-sm">
      <iframe
        src={fileUrl}
        title={`Pratinjau ${title}`}
        className="aspect-4/3 w-full lg:aspect-16/10"
        loading="lazy"
      />
    </div>
  );
}

function PreviewFallback({
  heading,
  body,
}: {
  heading: string;
  body: string;
}) {
  return (
    <div className="flex aspect-4/3 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 text-center lg:aspect-16/10">
      <p className="text-sm font-medium text-slate-900">{heading}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{body}</p>
    </div>
  );
}
