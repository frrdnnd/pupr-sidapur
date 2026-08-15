/**
 * Utilitas untuk mengubah link Google Drive yang disimpan admin menjadi
 * URL preview (iframe) dan URL download.
 *
 * Format link yang didukung:
 *   https://drive.google.com/file/d/FILE_ID/view?usp=sharing
 *   https://drive.google.com/open?id=FILE_ID
 *   https://drive.google.com/uc?id=FILE_ID&export=download
 *   https://drive.google.com/drive/folders/FOLDER_ID
 *   https://docs.google.com/document|spreadsheets|presentation/d/FILE_ID/edit
 */

export type DriveKind = "file" | "folder" | "docs" | "unknown";

export interface DriveLinkInfo {
  /** ID berkas/folder bila berhasil di-parse. */
  id: string | null;
  kind: DriveKind;
  /** URL untuk <iframe>, null bila tidak bisa di-preview (mis. folder). */
  previewUrl: string | null;
  /** URL unduh langsung, null bila tidak tersedia. */
  downloadUrl: string | null;
  /** Link asli, selalu tersedia sebagai fallback "Buka di Google Drive". */
  originalUrl: string;
}

/** Segmen path untuk Google Docs editor yang punya mode preview. */
const DOCS_APPS = ["document", "spreadsheets", "presentation", "forms"] as const;

export function parseDriveLink(rawLink: string): DriveLinkInfo {
  const originalUrl = rawLink.trim();

  const fallback: DriveLinkInfo = {
    id: null,
    kind: "unknown",
    previewUrl: null,
    downloadUrl: null,
    originalUrl,
  };

  let url: URL;
  try {
    url = new URL(originalUrl);
  } catch {
    return fallback;
  }

  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split("/").filter(Boolean);

  // --- docs.google.com/<app>/d/<ID>/... -------------------------------
  if (host === "docs.google.com") {
    const app = segments[0] as (typeof DOCS_APPS)[number] | undefined;
    const idIndex = segments.indexOf("d");
    const id = idIndex >= 0 ? segments[idIndex + 1] : undefined;

    if (app && DOCS_APPS.includes(app) && id) {
      return {
        id,
        kind: "docs",
        previewUrl: `https://docs.google.com/${app}/d/${id}/preview`,
        // Google Docs native tidak punya unduhan langsung tanpa format,
        // arahkan ke ekspor PDF yang paling umum dipakai.
        downloadUrl:
          app === "forms"
            ? null
            : `https://docs.google.com/${app}/d/${id}/export?format=pdf`,
        originalUrl,
      };
    }
    return fallback;
  }

  if (host !== "drive.google.com" && host !== "drive.usercontent.google.com") {
    return fallback;
  }

  // --- /drive/folders/<ID> --------------------------------------------
  const folderIndex = segments.indexOf("folders");
  if (folderIndex >= 0 && segments[folderIndex + 1]) {
    const id = segments[folderIndex + 1];
    return {
      id,
      kind: "folder",
      // Folder tidak bisa di-embed sebagai preview berkas.
      previewUrl: null,
      downloadUrl: null,
      originalUrl,
    };
  }

  // --- /file/d/<ID>/view ----------------------------------------------
  const fileIndex = segments.indexOf("d");
  if (segments[0] === "file" && fileIndex >= 0 && segments[fileIndex + 1]) {
    return buildFileInfo(segments[fileIndex + 1], originalUrl);
  }

  // --- /open?id=<ID>, /uc?id=<ID>, /download?id=<ID> -------------------
  const queryId = url.searchParams.get("id");
  if (queryId) {
    return buildFileInfo(queryId, originalUrl);
  }

  return fallback;
}

function buildFileInfo(id: string, originalUrl: string): DriveLinkInfo {
  return {
    id,
    kind: "file",
    previewUrl: `https://drive.google.com/file/d/${id}/preview`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
    originalUrl,
  };
}
