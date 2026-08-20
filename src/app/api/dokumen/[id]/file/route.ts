import { NextResponse } from "next/server";

import { getAllowedCategoryIds, isCategoryAllowed } from "@/lib/access";
import {
  canPreviewInBrowser,
  getDriveFileContent,
  GoogleDriveError,
} from "@/lib/google-drive";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/session";

/**
 * Menyalurkan isi berkas dari Google Drive ke pengguna.
 *
 * Berkas di Drive sengaja dibiarkan privat. Hanya endpoint inilah yang boleh
 * membacanya, dan hanya setelah memastikan:
 *   1. pengguna sudah login, dan
 *   2. kategori dokumen termasuk yang boleh ia akses.
 *
 * Isi berkas diteruskan sebagai aliran data — tidak pernah disimpan di server.
 *
 * ?mode=download  -> memaksa unduh
 * (tanpa mode)    -> ditampilkan di peramban bila jenisnya mendukung
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Belum login." }, { status: 401 });
  }

  const { id } = await params;
  const document = await prisma.document.findUnique({
    where: { id },
    select: { name: true, categoryId: true, driveFileId: true },
  });

  if (!document) {
    return NextResponse.json(
      { error: "Dokumen tidak ditemukan." },
      { status: 404 },
    );
  }

  const allowed = await getAllowedCategoryIds(session.user);
  if (!isCategoryAllowed(allowed, document.categoryId)) {
    return NextResponse.json(
      { error: "Anda tidak memiliki akses ke kategori dokumen ini." },
      { status: 403 },
    );
  }

  if (!document.driveFileId) {
    return NextResponse.json(
      {
        error:
          "Dokumen ini belum memiliki berkas di Google Drive. Minta admin mengunggah ulang berkasnya.",
      },
      { status: 409 },
    );
  }

  try {
    const file = await getDriveFileContent(document.driveFileId);
    const forceDownload =
      new URL(request.url).searchParams.get("mode") === "download";
    const inline = !forceDownload && canPreviewInBrowser(file.mimeType);

    const headers = new Headers({
      "Content-Type": file.mimeType,
      // Aplikasi internal: jangan sampai berkas tersimpan di cache bersama.
      "Cache-Control": "private, no-store",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    });
    if (file.size) headers.set("Content-Length", file.size);

    return new NextResponse(file.body, { headers });
  } catch (error) {
    if (error instanceof GoogleDriveError) {
      console.error("Gagal mengambil berkas Drive:", error.message);
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    console.error("Gagal menyalurkan berkas:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat membuka berkas." },
      { status: 500 },
    );
  }
}
