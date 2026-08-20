# Penjelasan Proyek SIDAPUR

**Sistem Informasi Data PUPR-PKPP** — aplikasi web internal untuk manajemen
dokumen Dinas Pekerjaan Umum dan Penataan Ruang – Perumahan dan Kawasan
Permukiman.

Dokumen ini disusun sebagai bahan penjelasan kepada mentor: apa yang dibangun,
mengapa dibangun seperti itu, dan apa yang belum selesai.

---

## Daftar Isi

1. [Ringkasan Satu Paragraf](#1-ringkasan-satu-paragraf)
2. [Masalah yang Diselesaikan](#2-masalah-yang-diselesaikan)
3. [Ruang Lingkup dan Batasan](#3-ruang-lingkup-dan-batasan)
4. [Pengguna dan Hak Akses](#4-pengguna-dan-hak-akses)
5. [Arsitektur Sistem](#5-arsitektur-sistem)
6. [Struktur Data](#6-struktur-data)
7. [Fitur per Halaman](#7-fitur-per-halaman)
8. [Keputusan Teknis dan Alasannya](#8-keputusan-teknis-dan-alasannya)
9. [Keamanan](#9-keamanan)
10. [Pengujian](#10-pengujian)
11. [Instalasi dan Deployment](#11-instalasi-dan-deployment)
12. [Keterbatasan dan Rencana Lanjutan](#12-keterbatasan-dan-rencana-lanjutan)
13. [Naskah Presentasi 10 Menit](#13-naskah-presentasi-10-menit)
14. [Kemungkinan Pertanyaan Mentor](#14-kemungkinan-pertanyaan-mentor)

---

## 1. Ringkasan Satu Paragraf

SIDAPUR adalah katalog dokumen internal dinas. Berkas aslinya tetap tersimpan di
Google Drive dinas; yang dikelola aplikasi ini adalah **metadata dan tautannya** —
nama dokumen, kategori, jenis, tahun, versi, keterangan, dan siapa yang
mengunggah. Staff bisa mencari dokumen berdasarkan nama atau tahun, menyaring per
kategori/jenis/versi, lalu membaca pratinjaunya langsung di dalam aplikasi tanpa
berpindah ke Google Drive. Seluruh halaman berada di balik login — tidak ada satu
pun bagian yang bisa diakses publik.

**Angka ringkas:**

| Aspek | Jumlah |
| --- | --- |
| Halaman (route) | 11 halaman + 1 endpoint API |
| Tabel database | 4 tabel + 1 enum |
| Operasi server (Server Action) | 14 |
| File kode sumber | 45 file, ±4.600 baris |
| Master data awal | 3 kategori, 22 jenis dokumen |

---

## 2. Masalah yang Diselesaikan

Sebelum ada sistem ini, dokumen perencanaan, monitoring-evaluasi, dan data
sektoral tersebar di banyak folder Google Drive. Persoalan yang muncul:

1. **Sulit dicari.** Untuk menemukan "DPA Perubahan 2024", pegawai harus tahu
   dokumen itu ada di folder siapa dan menelusuri manual.
2. **Tidak ada standar penamaan.** Satu jenis dokumen bisa dinamai berbeda-beda
   oleh tiap bidang.
3. **Tidak ada katalog terpusat.** Tidak ada tempat untuk melihat "dokumen
   Perencanaan tahun 2024 apa saja yang sudah ada".
4. **Riwayat tidak tercatat.** Tidak diketahui siapa yang menaruh dokumen dan
   kapan.

SIDAPUR menjawab keempatnya tanpa memindahkan berkas dari Google Drive, sehingga
kebiasaan kerja yang sudah berjalan tidak perlu diubah.

---

## 3. Ruang Lingkup dan Batasan

### Termasuk dalam lingkup

- Katalog metadata dokumen dengan pencarian dan penyaringan
- Pratinjau berkas Google Drive di dalam aplikasi
- Pengelolaan master data (kategori dan jenis dokumen) oleh admin
- Pengelolaan akun pegawai oleh admin
- Autentikasi dan pembatasan hak akses

### Sengaja tidak termasuk

| Tidak dibuat | Alasan |
| --- | --- |
| Unggah berkas ke server | Berkas sudah ada di Google Drive dinas; menyalinnya berarti menduplikasi penyimpanan dan menambah beban backup |
| Pendaftaran akun mandiri | Aplikasi internal — akun dibuat administrator, bukan swadaftar |
| Login Google/OAuth | Tidak semua pegawai punya akun Google kedinasan; menambah ketergantungan pada layanan luar |
| Alur persetujuan dokumen | Belum ada permintaan; dinas masih memakai proses manual |

---

## 4. Pengguna dan Hak Akses

Semua akun adalah pegawai internal. Tidak ada akses publik. Ada dua tingkat:

| Kemampuan | STAFF | ADMIN |
| --- | :---: | :---: |
| Login | ✅ | ✅ |
| Cari, lihat, pratinjau, unduh dokumen | ✅ | ✅ |
| Ubah password sendiri | ✅ | ✅ |
| Tambah / ubah / hapus dokumen | — | ✅ |
| Kelola kategori & jenis dokumen | — | ✅ |
| Kelola akun pengguna | — | ✅ |

Sistem selalu menyisakan **minimal satu admin** — admin terakhir tidak bisa
dihapus atau diturunkan menjadi staff, supaya sistem tidak pernah terkunci tanpa
pengelola.

---

## 5. Arsitektur Sistem

### Gambaran alur

```
Browser pegawai
      │
      ▼
[ Proxy autentikasi ]  ← menolak yang belum login; /admin/* hanya untuk ADMIN
      │
      ▼
[ Next.js Server ]
   ├── Server Component  → merender halaman di server
   └── Server Action     → menyimpan / mengubah / menghapus data
      │
      ▼
[ Prisma ORM ]
      │
      ▼
[ PostgreSQL ]  ← metadata dokumen saja, bukan berkasnya

Berkas asli  →  Google Drive  →  ditampilkan sebagai pratinjau (iframe)
```

### Satu aplikasi, bukan frontend–backend terpisah

Next.js adalah framework *fullstack*, sehingga tampilan dan logika server berada
dalam satu project dan satu proses. Pembagiannya ada di dalam folder, bukan di
server terpisah:

| Lokasi | Perannya |
| --- | --- |
| `src/app/**/page.tsx` | Halaman yang dilihat pengguna |
| `src/app/**/actions.ts` | Logika server: simpan, ubah, hapus |
| `src/app/api/auth/` | Endpoint autentikasi |
| `src/lib/` | Koneksi database, validasi, pemeriksaan hak akses |
| `src/proxy.ts` | Penjaga route di lapis terluar |
| `prisma/` | Skema database dan data awal |

### Teknologi

| Bagian | Pilihan | Versi |
| --- | --- | --- |
| Framework | Next.js (App Router) | 16.3.0 |
| Bahasa | TypeScript | 5 |
| Antarmuka | React + Tailwind CSS | 19.2 / v4 |
| Database | PostgreSQL | 16 |
| ORM | Prisma | 6.19.3 |
| Autentikasi | NextAuth.js (Credentials) | 4.24.15 |
| Validasi | Zod + React Hook Form | 4 / 7.85 |
| Hash password | bcrypt (12 rounds) | — |
| Kontainerisasi | Docker + Docker Compose | — |

---

## 6. Struktur Data

Empat tabel dengan relasi berjenjang: `Category` → `DocumentType` → `Document`,
ditambah `User` sebagai pencatat pengunggah.

### User

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `id` | String | Kunci utama |
| `name` | String | Nama pegawai |
| `email` | String | Unik, dipakai untuk login |
| `password` | String | **Hash bcrypt**, bukan teks asli |
| `role` | Enum | `ADMIN` atau `STAFF` |
| `createdAt` | DateTime | Otomatis |

### Category — master kategori

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `id` | String | Kunci utama |
| `name` | String | Unik. Awal: Perencanaan, Monev, Data Sektoral |

### DocumentType — master jenis dokumen

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `id` | String | Kunci utama |
| `name` | String | Unik **per kategori** |
| `categoryId` | String | Relasi ke `Category` |

### Document

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| `id` | String | Kunci utama |
| `categoryId` | String | Relasi ke `Category` |
| `documentTypeId` | String | Relasi ke `DocumentType` |
| `name` | String | Nama dokumen |
| `year` | Int | Tahun anggaran |
| `version` | String | Contoh: Murni, Perubahan |
| `description` | Text | Opsional |
| `driveLink` | String | URL Google Drive |
| `uploadedById` | String | Relasi ke `User` |
| `createdAt` | DateTime | Tanggal upload, otomatis |
| `updatedAt` | DateTime | Otomatis saat diubah |

### Aturan relasi yang penting

- **`onDelete: Restrict`** pada `Document` → kategori, jenis dokumen, dan akun
  pengguna **tidak bisa dihapus** selama masih dipakai dokumen. Ini mencegah
  hilangnya riwayat secara tidak sengaja.
- **`onDelete: Cascade`** dari `Category` ke `DocumentType` → menghapus kategori
  kosong ikut membersihkan jenis dokumen di dalamnya.
- **Indeks** pada `categoryId`, `documentTypeId`, `year`, dan `name` agar
  pencarian dan penyaringan tetap cepat.

### Master data awal (22 jenis dokumen)

| Kategori | Jenis dokumen |
| --- | --- |
| **Perencanaan** (9) | Renstra, Renja, RKA, DPA, KAK, RAB, DED, Master Plan / Rencana Induk, Studi Kelayakan |
| **Monev** (7) | LAKIP / LKjIP, Laporan Bulanan, Laporan Triwulanan, Laporan Tahunan, Capaian Kinerja / Realisasi Anggaran, Evaluasi Renja, SPM |
| **Data Sektoral** (6) | Data Infrastruktur Jalan & Jembatan, Data Perumahan & Kawasan Permukiman, Data Irigasi & Sumber Daya Air, Data Tata Ruang / Spasial (GIS), Data Aset, Profil Dinas |

---

## 7. Fitur per Halaman

| Route | Akses | Isi |
| --- | :---: | --- |
| `/login` | Publik | Form email + password |
| `/dashboard` | Login | 3 kartu kategori + pencarian global |
| `/dashboard/[kategori]` | Login | Daftar dokumen + filter jenis/tahun/versi |
| `/dashboard/dokumen/[id]` | Login | Metadata, pratinjau Drive, tombol unduh |
| `/profil` | Login | Info akun + ubah password |
| `/admin/dokumen` | ADMIN | Tabel semua dokumen, filter, hapus, halaman bernomor |
| `/admin/dokumen/tambah` | ADMIN | Form tambah dokumen |
| `/admin/dokumen/[id]/edit` | ADMIN | Form ubah dokumen |
| `/admin/master-data` | ADMIN | Kelola kategori & jenis dokumen |
| `/admin/users` | ADMIN | Tambah akun, reset password, ubah role |

### Detail yang layak ditonjolkan

**Dropdown bertingkat.** Pada form dokumen, pilihan *jenis dokumen* menyesuaikan
*kategori* yang dipilih. Saat kategori diganti, jenis dokumen otomatis
dikosongkan agar tidak tersimpan pasangan yang tidak cocok. Server juga
memverifikasi ulang bahwa jenis dokumen benar-benar milik kategori tersebut.

**Filter tercermin di URL.** Hasil penyaringan tersimpan di alamat halaman
(`/dashboard/perencanaan?tahun=2024&versi=Perubahan`), sehingga bisa
di-*bookmark* atau dikirim ke rekan kerja.

**Slug kategori otomatis.** "Data Sektoral" menjadi `/dashboard/data-sektoral`.
Slug diturunkan dari nama saat program berjalan, bukan disimpan sebagai kolom —
jadi ketika admin mengganti nama kategori, alamatnya ikut berubah tanpa perlu
mengurus data tambahan.

---

## 8. Keputusan Teknis dan Alasannya

Bagian ini yang paling sering ditanyakan. Setiap pilihan punya konsekuensi yang
disadari.

### 8.1 Menyimpan tautan Google Drive, bukan mengunggah berkas

**Alasan:** berkas sudah ada di Drive dinas. Menyalinnya ke server berarti
menyediakan penyimpanan besar, mengurus backup berkas, dan menduplikasi data yang
sudah aman.

**Akibatnya:** database tetap kecil (hanya teks), backup cepat, dan pemindahan
server jadi ringan.

**Konsekuensi yang diterima:** aplikasi bergantung pada Google Drive. Bila izin
berbagi berkas masih privat, pratinjau tidak akan tampil — dan itu perilaku
Google, bukan kesalahan aplikasi. Karena itu di form admin diberi keterangan agar
izin berbagi diatur minimal "siapa saja yang memiliki link".

### 8.2 Master data disimpan di database, bukan ditulis di kode

**Alasan:** kategori dan jenis dokumen pasti berubah seiring waktu. Kalau ditulis
di kode, setiap penambahan jenis dokumen harus lewat programmer.

**Akibatnya:** admin bisa menambah "Laporan Semesteran" sendiri lewat menu Master
Data tanpa menyentuh kode sama sekali.

### 8.3 Satu aplikasi fullstack, bukan frontend–backend terpisah

**Alasan:** pengelola sistem ini nantinya tim kecil. Dua project terpisah berarti
dua deployment, dua konfigurasi, dan dua tempat untuk salah.

**Akibatnya:** satu perintah untuk menjalankan, satu file konfigurasi, satu
proses untuk dipantau.

### 8.4 Autentikasi Credentials, bukan login Google

**Alasan:** tidak semua pegawai memiliki akun Google kedinasan, dan aplikasi
internal sebaiknya tidak bergantung pada layanan luar untuk bisa masuk.

**Akibatnya:** admin punya kendali penuh atas siapa yang bisa masuk. Konsekuensinya,
pengelolaan password menjadi tanggung jawab dinas — karena itu disediakan fitur
reset password oleh admin dan ubah password mandiri.

### 8.5 Sesi berbasis JWT

Provider Credentials pada NextAuth mensyaratkan strategi JWT. Sesi diberi masa
berlaku **8 jam** menyesuaikan satu hari kerja. Peran (`role`) diambil ulang dari
database saat sesi diperbarui, sehingga perubahan hak akses langsung berlaku
tanpa menunggu pengguna logout.

### 8.6 Validasi ditulis sekali, dipakai dua kali

Semua aturan validasi ada di satu berkas (`src/lib/validations.ts`) memakai Zod,
lalu dipakai bersama oleh:

- **React Hook Form di browser** — memberi peringatan seketika tanpa menunggu server
- **Server Action di server** — memastikan data tetap valid meski pemeriksaan di
  browser dilewati

Aturan tidak bisa berbeda antara keduanya karena sumbernya satu.

### 8.7 Validasi khusus tautan Google Drive

Tidak cukup memeriksa "apakah ini URL". Sistem memastikan host-nya benar-benar
`drive.google.com` atau `docs.google.com`, lalu mengurai ID berkasnya untuk
menyusun alamat pratinjau dan unduhan. Tautan Dropbox atau alamat sembarangan
ditolak.

### 8.8 Migrasi database dipisah dari aplikasi saat deployment

Pada `docker-compose.prod.yml` ada tiga layanan: `db`, `migrate`, dan `app`.
Layanan `migrate` berjalan sekali lalu berhenti; `app` baru menyala setelah
migrasi sukses.

**Alasan:** Prisma CLI menarik banyak paket pendukung. Kalau ikut dikirim ke
aplikasi, ukuran image membengkak padahal hanya dipakai sekali saat deploy.

---

## 9. Keamanan

### Tiga lapis otorisasi

Pembatasan hak akses tidak hanya mengandalkan tampilan.

| Lapis | Letak | Yang dilakukan |
| --- | --- | --- |
| 1. Tampilan | `src/components/app-nav.tsx` | Menu admin disembunyikan dari staff |
| 2. Proxy | `src/proxy.ts` | Semua route wajib login; `/admin/*` ditolak untuk non-admin |
| 3. Server Action | `assertAdmin()` di tiap aksi | Setiap operasi tulis memeriksa ulang peran |

Lapis ketiga yang paling menentukan. Lapis pertama hanya kenyamanan — menu yang
disembunyikan tetap bisa ditebak alamatnya. Lapis kedua bisa dilewati bila
seseorang mengirim permintaan langsung ke halaman yang boleh ia akses. Karena itu
setiap aksi tulis memeriksa perannya sendiri di server.

### Perlindungan lain

- **Password di-hash bcrypt 12 rounds** — tidak pernah disimpan sebagai teks asli
- **Perbandingan password tetap dijalankan** meski email tidak terdaftar, agar
  selisih waktu balasan tidak membocorkan email mana yang ada di sistem
- **Pencegahan open-redirect** — parameter `callbackUrl` setelah login hanya
  menerima alamat internal
- **Halaman ditandai `noindex`** — aplikasi internal tidak boleh muncul di mesin
  pencari
- **Tidak ada kredensial di dalam kode** — semuanya lewat environment variable,
  dan file `.env` tidak ikut masuk repository
- **Iframe pratinjau dibatasi `sandbox`** — hanya izin yang diperlukan Drive

---

## 10. Pengujian

Selama pengembangan, aplikasi diuji melalui HTTP sungguhan terhadap PostgreSQL
asli — bukan data tiruan. Total **79 pemeriksaan** dijalankan dan seluruhnya
lulus, mencakup:

| Kelompok | Contoh yang diperiksa |
| --- | --- |
| Proteksi route | 6 halaman menolak akses sebelum login |
| Autentikasi | Password salah ditolak; email huruf besar tetap diterima |
| CRUD dokumen | Tambah, ubah, hapus, beserta 5 kasus validasi gagal |
| Pencarian & filter | Cari per nama dan per tahun; filter silang antar kategori |
| Master data | Tolak duplikat; tolak hapus data yang masih dipakai |
| Hak akses | Staff diblokir dari 4 halaman admin |
| **Uji tembus** | Staff mengirim perintah admin ke halaman yang boleh ia akses — **tidak ada data yang berhasil ditulis** |
| Ganti password | Password lama salah ditolak; password lama tidak berlaku lagi setelah diganti |

Selain itu dijalankan pemeriksaan kualitas kode: `tsc --noEmit` (tipe data),
ESLint, `prisma validate`, dan `next build` — semuanya bersih tanpa peringatan.

> **Catatan jujur:** pemeriksaan di atas dijalankan lewat skrip verifikasi selama
> pengembangan dan **belum dijadikan test suite otomatis di dalam repository**.
> Menambahkannya adalah prioritas pertama pada rencana lanjutan.

---

## 11. Instalasi dan Deployment

### Menjalankan di komputer sendiri

```bash
git clone https://github.com/frrdnnd/pupr-sidapur.git
cd pupr-sidapur
npm install

cp .env.example .env      # lalu isi NEXTAUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD

docker compose up -d      # nyalakan PostgreSQL, tunggu sampai (healthy)
npx prisma migrate deploy # buat tabel
npx prisma db seed        # isi master data + akun admin

npm run dev               # buka http://localhost:3000
```

### Deployment ke server dinas

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Satu perintah menyalakan tiga layanan berurutan: database menyala → migrasi dan
data awal dijalankan → aplikasi start. Yang wajib diganti di `.env` sebelum
deploy: `NEXTAUTH_SECRET` (dibuat acak), `NEXTAUTH_URL` (domain asli),
`POSTGRES_PASSWORD`, dan `ADMIN_PASSWORD`.

Port database sengaja **tidak** dibuka ke internet — hanya bisa diakses dari
dalam jaringan container.

### Backup

Karena berkas ada di Google Drive, yang perlu di-backup hanya metadata:

```bash
docker compose exec -T db pg_dump -U sidapur sidapur > backup-$(date +%F).sql
```

Ukurannya kecil sehingga bisa dijadwalkan harian.

---

## 12. Keterbatasan dan Rencana Lanjutan

Bagian ini sebaiknya disampaikan lebih dulu sebelum ditanya — menunjukkan bahwa
batasannya memang disadari.

| Keterbatasan saat ini | Rencana perbaikan |
| --- | --- |
| Belum ada test suite otomatis di repository | Menambahkan pengujian otomatis dari skrip verifikasi yang sudah ada |
| Halaman daftar per kategori memuat seluruh dokumen sekaligus | Menambahkan halaman bernomor seperti yang sudah ada di panel admin |
| Belum ada catatan aktivitas (audit log) | Menambahkan tabel log untuk mencatat siapa mengubah apa dan kapan |
| Pratinjau bergantung pada izin berbagi Google Drive | Menambahkan penanda otomatis untuk tautan yang tidak bisa diakses |
| Hanya dua tingkat peran | Menambahkan peran per bidang bila dinas membutuhkan |
| Belum ada ekspor daftar dokumen ke Excel/PDF | Menambahkan tombol ekspor pada halaman daftar |
| Pencarian belum menangani salah ketik | Memakai fitur pencarian teks penuh PostgreSQL |

---

## 13. Naskah Presentasi 10 Menit

Urutan yang disarankan — bergerak dari masalah ke solusi, baru ke teknis.

**Menit 1–2 — Masalah.**
Mulai dari keluhan nyata, bukan teknologi. *"Dokumen dinas tersebar di banyak
folder Drive. Untuk mencari DPA Perubahan 2024, pegawai harus tahu dulu itu ada
di folder siapa."*

**Menit 2–3 — Gagasan solusi.**
*"Saya tidak memindahkan berkasnya. Berkas tetap di Drive. Yang saya buat adalah
katalognya — supaya bisa dicari, disaring, dan dibaca tanpa berpindah aplikasi."*
Sebutkan bahwa ini keputusan sadar, bukan karena tidak bisa membuat fitur unggah.

**Menit 3–6 — Demonstrasi langsung.** Ini bagian terpenting; jangan hanya bicara.

1. Buka `/dashboard` — tunjukkan tiga kartu kategori dan jumlah dokumennya
2. Ketik "DPA" di pencarian → hasil muncul
3. Klik satu dokumen → tunjukkan pratinjau Drive tampil di dalam aplikasi
4. Masuk ke **Tambah Dokumen** → tunjukkan dropdown jenis berubah mengikuti
   kategori
5. Tempel tautan Dropbox → tunjukkan sistem menolaknya
6. Buka **Master Data** → tambah satu jenis dokumen baru, tunjukkan langsung
   muncul di form tanpa mengubah kode

**Menit 6–8 — Keamanan.**
Jelaskan tiga lapis otorisasi, dan sampaikan uji tembusnya: *"Saya coba kirim
perintah admin dari akun staff langsung ke server, melewati tampilan. Tidak ada
data yang berhasil ditulis, karena setiap operasi memeriksa perannya sendiri di
server."* Ini poin yang membedakan dari sekadar menyembunyikan tombol.

**Menit 8–9 — Cara menjalankan dan menyerahkan.**
Tunjukkan bahwa deployment cukup satu perintah `docker compose`, dan README sudah
memuat instruksi lengkap sampai backup. Tekankan tidak ada kredensial di kode.

**Menit 9–10 — Batasan dan rencana.**
Sampaikan sendiri daftar di Bagian 12. Menyebut keterbatasan lebih dulu
menunjukkan penguasaan, bukan kelemahan.

---

## 14. Kemungkinan Pertanyaan Mentor

**"Kenapa tidak sekalian unggah berkasnya ke server?"**
Berkas sudah ada di Drive dinas dan sudah ter-backup Google. Menyalinnya berarti
menyediakan penyimpanan besar dan mengurus backup berkas sendiri, padahal
manfaatnya kecil. Dengan cara ini database hanya berisi teks sehingga ringan
dipindah dan cepat di-backup. Konsekuensinya kami bergantung pada Drive — itu
diterima karena dinas memang sudah memakai Drive setiap hari.

**"Kalau Google Drive diblokir atau internet mati, bagaimana?"**
Katalognya tetap bisa dibuka dan dicari karena berjalan di server dinas —
metadata tidak hilang. Yang tidak muncul hanya pratinjau berkasnya. Jadi
informasi "dokumen apa saja yang ada" tetap tersedia.

**"Bagaimana kalau dokumennya sudah puluhan ribu?"**
Kolom yang dipakai untuk mencari dan menyaring sudah diberi indeks, dan panel
admin sudah memakai halaman bernomor. Yang belum: halaman daftar per kategori di
sisi staff masih memuat semuanya sekaligus — ini sudah masuk daftar perbaikan.

**"Apakah keamanannya bisa ditembus?"**
Pembatasan tidak hanya di tampilan. Sudah diuji dengan mengirim perintah admin
dari akun staff langsung ke server, melewati antarmuka — tidak ada data yang
berhasil ditulis. Password disimpan sebagai hash bcrypt, dan tidak ada satu pun
kredensial yang ditulis di dalam kode.

**"Kenapa hanya dua peran?"**
Karena kebutuhan yang teridentifikasi baru dua: yang mengelola dan yang membaca.
Struktur datanya memakai enum sehingga penambahan peran baru — misalnya per
bidang — tidak memerlukan perombakan.

**"Siapa yang bisa menghapus dokumen, dan ada jejaknya?"**
Hanya admin, dan penghapusan meminta konfirmasi. Setiap dokumen mencatat siapa
pengunggahnya. Namun catatan aktivitas menyeluruh (siapa mengubah apa dan kapan)
belum ada — sudah masuk rencana lanjutan.

**"Kalau pegawai pindah atau keluar?"**
Admin bisa menurunkan perannya menjadi staff atau menghapus akunnya. Bila akun
tersebut pernah mengunggah dokumen, sistem menolak penghapusan agar riwayat
pengunggah tidak hilang — dalam kasus itu yang disarankan adalah mencabut
aksesnya, bukan menghapus jejaknya.

**"Bisa diakses dari luar kantor?"**
Bisa, bila dipasang di server yang punya alamat publik. Sudah disiapkan
konfigurasi Docker dan contoh reverse proxy Nginx beserta HTTPS di README. Karena
seluruh halaman berada di balik login, membukanya ke internet tidak membuat
dokumen menjadi publik.

**"Berapa lama pengerjaannya dan apa yang belum selesai?"**
Fungsi inti sudah lengkap dan teruji: autentikasi, CRUD dokumen, master data,
pengelolaan pengguna, pencarian, dan pratinjau. Yang belum: test suite otomatis
di repository, catatan aktivitas, dan ekspor laporan — semuanya ada di Bagian 12.

**"Kenapa memilih Next.js?"**
Karena tampilan dan logika server bisa berada dalam satu project, sehingga hanya
ada satu hal yang perlu dijalankan dan di-deploy. Untuk sistem yang akan dikelola
tim kecil di dinas, mengurangi jumlah bagian yang bergerak lebih berharga
daripada memisahkan frontend dan backend.
