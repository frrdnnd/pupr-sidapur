import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * Integrasi Google Drive memakai SATU akun dinas (misal admindatapurriau).
 *
 * Aplikasi tidak memakai akun Google milik pegawai yang sedang login.
 * Sebagai gantinya, akun dinas diotorisasi SEKALI lewat `npm run drive:auth`,
 * lalu refresh token-nya disimpan di environment variable. Dengan begitu:
 *
 *   - Arsip terkumpul di satu akun milik dinas, bukan tersebar di akun pribadi
 *   - Pegawai tetap masuk aplikasi dengan email + password biasa
 *   - Berkas tetap PRIVAT di Drive; isinya disalurkan aplikasi hanya kepada
 *     pengguna yang sudah login dan berhak atas kategorinya
 *
 * Scope yang dipakai `drive.file` — aplikasi hanya bisa melihat dan mengelola
 * berkas yang dibuatnya sendiri, tidak bisa membaca isi Drive lainnya.
 */

const MAX_FILE_SIZE = 100 * 1024 * 1024;
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const DRIVE_API = "https://www.googleapis.com/drive/v3";
const DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3";
const FOLDER_MIME = "application/vnd.google-apps.folder";

export class GoogleDriveError extends Error {}

export function isDriveConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.GOOGLE_REFRESH_TOKEN,
  );
}

function requireConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new GoogleDriveError(
      "Google Drive belum dikonfigurasi. Jalankan `npm run drive:auth` lalu isi GOOGLE_REFRESH_TOKEN di file .env.",
    );
  }
  return { clientId, clientSecret, refreshToken };
}

// ------------------------------------------------------------ access token

/**
 * Access token berumur ±1 jam, jadi disimpan di memori proses supaya tidak
 * meminta token baru pada setiap unggahan.
 */
let cachedToken: { value: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.value;
  }

  const { clientId, clientSecret, refreshToken } = requireConfig();

  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  const result = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
    error_description?: string;
  };

  if (!response.ok || !result.access_token) {
    cachedToken = null;
    throw new GoogleDriveError(
      `Gagal memperbarui izin Google Drive (${result.error_description ?? response.status}). ` +
        "Refresh token mungkin sudah dicabut — jalankan ulang `npm run drive:auth`.",
    );
  }

  cachedToken = {
    value: result.access_token,
    expiresAt: Date.now() + (result.expires_in ?? 3600) * 1000,
  };
  return cachedToken.value;
}

async function driveFetch(url: string, init: RequestInit = {}) {
  const token = await getAccessToken();
  return fetch(url, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${token}` },
  });
}

// ----------------------------------------------------------------- folder

/** Mencari folder milik aplikasi berdasarkan nama, atau membuatnya. */
async function findOrCreateFolder(
  name: string,
  parentId?: string,
): Promise<string> {
  const conditions = [
    `mimeType = '${FOLDER_MIME}'`,
    `name = '${name.replace(/'/g, "\\'")}'`,
    "trashed = false",
    parentId ? `'${parentId}' in parents` : null,
  ].filter(Boolean);

  const search = await driveFetch(
    `${DRIVE_API}/files?q=${encodeURIComponent(conditions.join(" and "))}&fields=files(id)&pageSize=1`,
  );
  const found = (await search.json()) as {
    files?: Array<{ id: string }>;
    error?: { message?: string };
  };

  if (!search.ok) {
    throw new GoogleDriveError(
      found.error?.message ?? "Gagal membaca folder di Google Drive.",
    );
  }
  if (found.files?.[0]) return found.files[0].id;

  const create = await driveFetch(`${DRIVE_API}/files?fields=id`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      mimeType: FOLDER_MIME,
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });
  const created = (await create.json()) as {
    id?: string;
    error?: { message?: string };
  };

  if (!create.ok || !created.id) {
    throw new GoogleDriveError(
      created.error?.message ?? `Gagal membuat folder "${name}" di Google Drive.`,
    );
  }
  return created.id;
}

/**
 * Folder induk tempat seluruh arsip SIDAPUR berada, agar Drive akun dinas
 * tidak berantakan. Bisa ditentukan lewat GOOGLE_DRIVE_ROOT_FOLDER_ID.
 */
let rootFolderPromise: Promise<string> | null = null;

function ensureRootFolder(): Promise<string> {
  const configured = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID;
  if (configured) return Promise.resolve(configured);

  rootFolderPromise ??= findOrCreateFolder(
    process.env.GOOGLE_DRIVE_ROOT_FOLDER_NAME || "SIDAPUR",
  ).catch((error) => {
    rootFolderPromise = null;
    throw error;
  });
  return rootFolderPromise;
}

/** Mencegah dua unggahan bersamaan membuat folder kategori ganda. */
const categoryFolderLocks = new Map<string, Promise<string>>();

/**
 * Memastikan kategori punya folder sendiri di Drive, lalu mengingat ID-nya
 * di database supaya unggahan berikutnya tidak perlu mencari lagi.
 */
export async function ensureCategoryFolder(category: {
  id: string;
  name: string;
  driveFolderId: string | null;
}): Promise<string> {
  if (category.driveFolderId) return category.driveFolderId;

  const existing = categoryFolderLocks.get(category.id);
  if (existing) return existing;

  const task = (async () => {
    const parentId = await ensureRootFolder();
    const folderId = await findOrCreateFolder(category.name, parentId);
    await prisma.category.update({
      where: { id: category.id },
      data: { driveFolderId: folderId },
    });
    return folderId;
  })().finally(() => categoryFolderLocks.delete(category.id));

  categoryFolderLocks.set(category.id, task);
  return task;
}

// ----------------------------------------------------------------- berkas

export function validateDriveFile(file: File): string | null {
  if (!file || !file.name || file.size === 0) {
    return "Pilih berkas yang akan diunggah.";
  }
  if (file.size > MAX_FILE_SIZE) {
    return `Ukuran berkas maksimal ${MAX_FILE_SIZE / 1024 / 1024} MB.`;
  }
  return null;
}

export interface UploadedDriveFile {
  id: string;
  webViewLink: string;
  mimeType: string;
}

/**
 * Mengunggah berkas ke folder kategori di Drive akun dinas.
 * Berkas sengaja TIDAK dibuat publik — isinya disalurkan lewat aplikasi.
 */
export async function uploadDocumentFile(
  file: File,
  folderId: string,
): Promise<UploadedDriveFile> {
  const body = new FormData();
  body.append(
    "metadata",
    new Blob(
      [JSON.stringify({ name: file.name, parents: [folderId] })],
      { type: "application/json" },
    ),
  );
  body.append("file", file);

  const response = await driveFetch(
    `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,webViewLink,mimeType`,
    { method: "POST", body },
  );
  const result = (await response.json()) as {
    id?: string;
    webViewLink?: string;
    mimeType?: string;
    error?: { message?: string };
  };

  if (!response.ok || !result.id) {
    throw new GoogleDriveError(
      result.error?.message ?? "Unggah berkas ke Google Drive gagal.",
    );
  }

  return {
    id: result.id,
    webViewLink:
      result.webViewLink ?? `https://drive.google.com/file/d/${result.id}/view`,
    mimeType: result.mimeType || file.type || "application/octet-stream",
  };
}

/**
 * Memindahkan berkas ke folder lain — dipakai saat admin mengubah kategori
 * dokumen, supaya susunan folder di Drive tetap sesuai kategorinya.
 */
export async function moveDriveFile(
  fileId: string,
  newParentId: string,
): Promise<void> {
  const id = encodeURIComponent(fileId);

  const current = await driveFetch(`${DRIVE_API}/files/${id}?fields=parents`);
  const meta = (await current.json()) as { parents?: string[] };
  const previousParents = (meta.parents ?? []).join(",");

  const params = new URLSearchParams({ addParents: newParentId, fields: "id" });
  if (previousParents) params.set("removeParents", previousParents);

  const response = await driveFetch(`${DRIVE_API}/files/${id}?${params}`, {
    method: "PATCH",
  });
  if (!response.ok) {
    // Bukan kegagalan fatal: dokumen tetap bisa dibuka, hanya letak folder
    // di Drive yang belum sesuai.
    console.error("Gagal memindahkan berkas ke folder kategori baru.");
  }
}

/** Menghapus berkas di Drive. Kegagalan tidak dianggap fatal. */
export async function deleteDriveFile(fileId: string): Promise<void> {
  try {
    await driveFetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}`, {
      method: "DELETE",
    });
  } catch (error) {
    console.error("Gagal menghapus berkas di Google Drive:", error);
  }
}

export interface DriveFileContent {
  body: ReadableStream<Uint8Array>;
  mimeType: string;
  size: string | null;
  name: string;
}

/**
 * Mengambil isi berkas dari Drive untuk disalurkan ke pengguna yang berhak.
 * Berkas tidak pernah disimpan di server — aliran datanya diteruskan langsung.
 */
export async function getDriveFileContent(
  fileId: string,
): Promise<DriveFileContent> {
  const id = encodeURIComponent(fileId);

  const metaResponse = await driveFetch(
    `${DRIVE_API}/files/${id}?fields=name,mimeType,size`,
  );
  const meta = (await metaResponse.json()) as {
    name?: string;
    mimeType?: string;
    size?: string;
    error?: { message?: string };
  };
  if (!metaResponse.ok) {
    throw new GoogleDriveError(
      meta.error?.message ?? "Berkas tidak ditemukan di Google Drive.",
    );
  }

  const fileResponse = await driveFetch(`${DRIVE_API}/files/${id}?alt=media`);
  if (!fileResponse.ok || !fileResponse.body) {
    throw new GoogleDriveError("Gagal mengambil isi berkas dari Google Drive.");
  }

  return {
    body: fileResponse.body,
    mimeType: meta.mimeType ?? "application/octet-stream",
    size: meta.size ?? null,
    name: meta.name ?? "dokumen",
  };
}

/** Jenis berkas yang bisa dipratinjau langsung oleh peramban. */
export function canPreviewInBrowser(mimeType: string): boolean {
  return (
    mimeType === "application/pdf" ||
    mimeType.startsWith("image/") ||
    mimeType.startsWith("text/plain")
  );
}
