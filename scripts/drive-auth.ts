/**
 * Otorisasi akun Google Drive dinas — dijalankan SEKALI saat pemasangan.
 *
 *   npm run drive:auth
 *
 * Skrip ini membuka layar izin Google. Masuklah memakai akun Drive dinas
 * (misalnya admindatapurriau@gmail.com), bukan akun pribadi. Hasil akhirnya
 * berupa GOOGLE_REFRESH_TOKEN yang perlu ditempel ke file .env.
 *
 * Prasyarat di Google Cloud Console:
 *   1. Aktifkan Google Drive API
 *   2. Buat OAuth Client ID bertipe "Web application"
 *   3. Tambahkan Authorized redirect URI berikut:
 *        http://localhost:5353/oauth2callback
 *   4. Ubah status publikasi menjadi "In production" — kalau dibiarkan
 *      "Testing", refresh token akan kedaluwarsa setiap 7 hari.
 */

import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const PORT = 5353;
const REDIRECT_URI = `http://localhost:${PORT}/oauth2callback`;
const SCOPE = "https://www.googleapis.com/auth/drive.file";

/** Membaca .env tanpa dependensi tambahan. */
function loadEnvFile() {
  let raw: string;
  try {
    raw = readFileSync(".env", "utf8");
  } catch {
    return;
  }
  for (const line of raw.split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const [, key, rawValue] = match;
    if (process.env[key]) continue;
    process.env[key] = rawValue.replace(/^["']|["']$/g, "");
  }
}

loadEnvFile();

const clientId = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (!clientId || !clientSecret) {
  console.error(
    "\n✗ GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET belum diisi di file .env.\n" +
      "  Buat dulu OAuth Client ID di https://console.cloud.google.com/apis/credentials\n",
  );
  process.exit(1);
}

const authUrl =
  "https://accounts.google.com/o/oauth2/v2/auth?" +
  new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    // Selalu tampilkan layar izin supaya refresh token pasti diterbitkan.
    prompt: "consent",
  });

function page(title: string, body: string) {
  return `<!doctype html><meta charset="utf-8"><title>${title}</title>
<body style="font-family:system-ui,sans-serif;max-width:34rem;margin:4rem auto;line-height:1.6">
<h1 style="font-size:1.25rem">${title}</h1>${body}</body>`;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  if (url.pathname !== "/oauth2callback") {
    res.writeHead(404).end("Not found");
    return;
  }

  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");

  if (error || !code) {
    res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
    res.end(page("Otorisasi dibatalkan", `<p>Google membalas: ${error ?? "tanpa kode"}.</p>`));
    console.error(`\n✗ Otorisasi gagal: ${error ?? "kode tidak diterima"}\n`);
    server.close();
    process.exitCode = 1;
    return;
  }

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: REDIRECT_URI,
    }),
  });
  const token = (await tokenResponse.json()) as {
    refresh_token?: string;
    error_description?: string;
  };

  if (!tokenResponse.ok || !token.refresh_token) {
    res.writeHead(500, { "Content-Type": "text/html; charset=utf-8" });
    res.end(page("Gagal menukar kode", "<p>Silakan periksa terminal.</p>"));
    console.error(
      `\n✗ Gagal memperoleh refresh token: ${token.error_description ?? "tidak diketahui"}\n`,
    );
    server.close();
    process.exitCode = 1;
    return;
  }

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(
    page(
      "Berhasil",
      "<p>Akun Google Drive dinas sudah diotorisasi. Silakan kembali ke terminal untuk menyalin token.</p>",
    ),
  );

  console.log("\n✓ Otorisasi berhasil. Tambahkan baris ini ke file .env:\n");
  console.log(`GOOGLE_REFRESH_TOKEN="${token.refresh_token}"\n`);
  console.log("Setelah itu jalankan ulang aplikasinya.\n");

  server.close();
});

server.listen(PORT, () => {
  console.log("\nBuka tautan berikut di peramban, lalu masuk memakai akun Drive dinas:\n");
  console.log(authUrl + "\n");
  console.log(`Menunggu balasan Google di ${REDIRECT_URI} …\n`);
});
