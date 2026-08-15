# SIDAPUR — Sistem Informasi Data PUPR-PKPP

Aplikasi web **internal** untuk manajemen dokumen Dinas Pekerjaan Umum dan
Penataan Ruang – Perumahan dan Kawasan Permukiman.

Seluruh halaman berada di balik autentikasi — tidak ada bagian aplikasi yang
bisa diakses publik. Dokumen tidak diunggah ke server, melainkan disimpan di
Google Drive; SIDAPUR mengelola **metadata + link**-nya dan menyediakan
pratinjau langsung di dalam aplikasi.

---

## Daftar Isi

1. [Fitur](#fitur)
2. [Teknologi](#teknologi)
3. [Kebutuhan Sistem](#kebutuhan-sistem)
4. [Instalasi Local Development](#instalasi-local-development)
5. [Mengganti Password Admin Pertama Kali](#mengganti-password-admin-pertama-kali)
6. [Perintah yang Tersedia](#perintah-yang-tersedia)
7. [Struktur Halaman](#struktur-halaman)
8. [Struktur Folder](#struktur-folder)
9. [Cara Kerja Link Google Drive](#cara-kerja-link-google-drive)
10. [Build Produksi](#build-produksi)
11. [Deploy ke VPS / Server Dinas](#deploy-ke-vps--server-dinas)
12. [Backup & Restore Database](#backup--restore-database)
13. [Troubleshooting](#troubleshooting)

---

## Fitur

### Untuk semua staff (role `STAFF` dan `ADMIN`)

- **Login** dengan email + password (akun dibuat oleh administrator).
- **Beranda** berisi 3 kartu kategori (Perencanaan, Monev, Data Sektoral)
  lengkap dengan jumlah dokumen dan daftar jenis dokumen di dalamnya.
- **Pencarian global** berdasarkan nama dokumen, keterangan, jenis, atau tahun.
- **Halaman per kategori** dengan filter jenis dokumen, tahun, dan versi.
  Semua filter tercermin di URL sehingga hasilnya bisa dibagikan antar staff.
- **Halaman detail dokumen**: metadata lengkap, pratinjau berkas Google Drive
  langsung di halaman (iframe), tombol *Buka di Google Drive* dan *Download*.
- **Ubah password sendiri** lewat menu profil.

### Tambahan untuk role `ADMIN`

- **CRUD dokumen** — form dengan dropdown kategori dan jenis dokumen yang
  saling bergantung (*dependent dropdown*), validasi link Google Drive, dan
  tanggal upload otomatis.
- **Kelola master data** — tambah/ubah/hapus Kategori dan Jenis Dokumen tanpa
  mengubah kode. Data yang masih dipakai dokumen tidak dapat dihapus.
- **Kelola pengguna** — buat akun staff baru, reset password, ubah role, hapus
  akun. Sistem selalu menyisakan minimal satu admin.

### Role

| Kemampuan                       | STAFF | ADMIN |
| ------------------------------- | :---: | :---: |
| Login                           |   ✅   |   ✅   |
| Cari, lihat, pratinjau, unduh   |   ✅   |   ✅   |
| Ubah password sendiri           |   ✅   |   ✅   |
| Tambah / ubah / hapus dokumen   |   —   |   ✅   |
| Kelola kategori & jenis dokumen |   —   |   ✅   |
| Kelola akun pengguna            |   —   |   ✅   |

Pembatasan role diterapkan di **tiga lapis**: navigasi (menu disembunyikan),
proxy/middleware (route `/admin/*` diblokir), dan di dalam setiap Server Action
(`assertAdmin()`), sehingga tidak bisa ditembus dengan memanipulasi request.

---

## Teknologi

| Bagian     | Pilihan                                        |
| ---------- | ---------------------------------------------- |
| Framework  | Next.js 16 (App Router) + TypeScript           |
| Styling    | Tailwind CSS v4                                |
| Database   | PostgreSQL 16                                  |
| ORM        | Prisma 6                                       |
| Auth       | NextAuth.js v4 — Credentials Provider, sesi JWT |
| Validasi   | Zod + React Hook Form                          |
| Password   | bcrypt (`bcryptjs`, 12 rounds)                 |
| Container  | Docker + Docker Compose                        |

Semua konfigurasi dibaca dari environment variable — tidak ada kredensial yang
ditulis di dalam kode.

---

## Kebutuhan Sistem

- **Node.js 20 atau lebih baru** (disarankan 22 LTS) — cek dengan `node -v`
- **npm 10+**
- **Docker** dan **Docker Compose v2** — untuk menjalankan PostgreSQL

> Jika Docker tidak tersedia, Anda bisa memakai PostgreSQL yang terpasang
> langsung di komputer; cukup arahkan `DATABASE_URL` ke server tersebut dan
> lewati langkah `docker compose up`.

---

## Instalasi Local Development

### 1. Install dependency

```bash
npm install
```

### 2. Siapkan file `.env`

```bash
cp .env.example .env
```

Buka `.env`, lalu **wajib** sesuaikan minimal dua hal:

```env
# Generate secret acak:  openssl rand -base64 32
NEXTAUTH_SECRET="<hasil-openssl-rand-base64-32>"

# Kredensial admin pertama
ADMIN_EMAIL="admin@dinaspupr.go.id"
ADMIN_PASSWORD="<password-sementara-minimal-8-karakter>"
```

Untuk development, nilai `DATABASE_URL` bawaan sudah cocok dengan
`docker-compose.yml`, jadi tidak perlu diubah.

### 3. Jalankan database

```bash
docker compose up -d
```

Perintah ini menyalakan PostgreSQL 16 di port `5432` dengan volume persisten
(`sidapur_pgdata`), sehingga data tidak hilang saat container di-restart.

Cek statusnya:

```bash
docker compose ps
```

### 4. Migrasi dan seed database

```bash
npx prisma migrate dev     # membuat semua tabel
npx prisma db seed         # mengisi master data + akun admin
```

Seed akan membuat:

- **3 kategori**: Perencanaan, Monev, Data Sektoral
- **22 jenis dokumen** yang terbagi ke tiga kategori tersebut
- **1 akun admin** sesuai `ADMIN_EMAIL` / `ADMIN_PASSWORD` di `.env`

> Seed bersifat *idempotent* — aman dijalankan berulang kali dan tidak akan
> membuat data ganda. Seed juga **tidak akan menimpa** password akun yang sudah
> ada, jadi password yang sudah Anda ganti tetap aman.

### 5. Jalankan aplikasi

```bash
npm run dev
```

Buka <http://localhost:3000>. Anda akan langsung diarahkan ke halaman login.
Masuk memakai `ADMIN_EMAIL` dan `ADMIN_PASSWORD` dari `.env`.

---

## Mengganti Password Admin Pertama Kali

Password admin awal berasal dari `.env` dan **harus segera diganti** setelah
login pertama:

1. Login sebagai admin.
2. Klik nama Anda di pojok kanan atas → **Ubah Password**.
3. Isi password saat ini (nilai `ADMIN_PASSWORD` dari `.env`), lalu password
   baru minimal 8 karakter.
4. Setelah berhasil, ganti juga nilai `ADMIN_PASSWORD` di `.env` menjadi
   placeholder agar password asli tidak tersimpan sebagai teks biasa —
   misalnya:

   ```env
   ADMIN_PASSWORD="sudah-diganti-lewat-aplikasi"
   ```

   Ini aman: seed tidak akan menimpa password akun yang sudah ada.

Untuk akun staff, administrator dapat me-reset password lewat
**Pengguna → Reset password**, lalu meminta yang bersangkutan menggantinya
sendiri lewat menu Ubah Password.

---

## Perintah yang Tersedia

| Perintah              | Kegunaan                                             |
| --------------------- | ---------------------------------------------------- |
| `npm run dev`         | Menjalankan development server (port 3000)           |
| `npm run build`       | Build produksi (`prisma generate` + `next build`)    |
| `npm start`           | Menjalankan hasil build produksi                     |
| `npm run lint`        | Menjalankan ESLint                                   |
| `npm run typecheck`   | Mengecek tipe TypeScript tanpa build                 |
| `npm run db:up`       | `docker compose up -d` — menyalakan PostgreSQL       |
| `npm run db:down`     | Mematikan container database                         |
| `npm run db:migrate`  | `prisma migrate dev` — membuat/menerapkan migrasi    |
| `npm run db:deploy`   | `prisma migrate deploy` — migrasi untuk produksi     |
| `npm run db:seed`     | Mengisi master data + akun admin                     |
| `npm run db:studio`   | Membuka Prisma Studio (GUI database)                 |
| `npm run db:reset`    | ⚠️ Menghapus seluruh data, migrasi ulang, lalu seed  |

---

## Struktur Halaman

| Route                       | Akses | Keterangan                                    |
| --------------------------- | :---: | --------------------------------------------- |
| `/login`                    | Publik | Form login email + password                  |
| `/`                         | Login | Otomatis diarahkan ke `/dashboard`            |
| `/dashboard`                | Login | 3 kartu kategori + pencarian global           |
| `/dashboard/[kategori]`     | Login | Daftar dokumen per kategori + filter          |
| `/dashboard/dokumen/[id]`   | Login | Detail, pratinjau Drive, download             |
| `/profil`                   | Login | Info akun + ubah password                     |
| `/admin/dokumen`            | ADMIN | Tabel semua dokumen + filter + hapus          |
| `/admin/dokumen/tambah`     | ADMIN | Form tambah dokumen                           |
| `/admin/dokumen/[id]/edit`  | ADMIN | Form edit dokumen                             |
| `/admin/master-data`        | ADMIN | Kelola Kategori & Jenis Dokumen               |
| `/admin/users`              | ADMIN | Kelola akun staff                             |

`[kategori]` memakai *slug* yang diturunkan dari nama kategori, misalnya
"Data Sektoral" → `/dashboard/data-sektoral`. Karena slug dihitung dari nama,
mengganti nama kategori lewat Master Data otomatis mengubah URL-nya — tidak ada
kolom slug yang perlu diurus terpisah.

---

## Struktur Folder

```
.
├── prisma/
│   ├── schema.prisma            # Definisi tabel & relasi
│   ├── migrations/              # Riwayat migrasi SQL
│   └── seed.ts                  # Seed master data + admin
├── src/
│   ├── proxy.ts                 # Proteksi route (dulu bernama middleware.ts)
│   ├── app/
│   │   ├── login/               # Halaman login
│   │   ├── api/auth/[...nextauth]/  # Endpoint NextAuth
│   │   └── (protected)/         # Semua halaman yang butuh login
│   │       ├── dashboard/
│   │       ├── admin/
│   │       └── profil/
│   ├── components/              # Komponen UI bersama
│   ├── lib/
│   │   ├── prisma.ts            # Instance PrismaClient
│   │   ├── auth.ts              # Konfigurasi NextAuth
│   │   ├── session.ts           # requireUser / requireAdmin / assertAdmin
│   │   ├── validations.ts       # Semua skema Zod
│   │   ├── queries.ts           # Query bersama (search, filter)
│   │   └── drive.ts             # Parser link Google Drive
│   └── types/next-auth.d.ts     # Perluasan tipe session (id + role)
├── docker-compose.yml           # DB untuk development
├── docker-compose.prod.yml      # App + DB untuk deployment
├── Dockerfile                   # Image produksi multi-stage
└── .env.example                 # Template environment variable
```

File `actions.ts` di dalam folder `admin/*` dan `profil/` berisi **Server
Action** — semuanya memvalidasi ulang input dengan Zod dan memeriksa role di
sisi server.

---

## Cara Kerja Link Google Drive

Administrator cukup menempelkan link berbagi dari Google Drive. Aplikasi akan
mengurai ID berkas secara otomatis dan menyusun URL pratinjau serta unduhan.

Format yang dikenali:

| Link yang ditempel                                        | Hasil                      |
| --------------------------------------------------------- | -------------------------- |
| `https://drive.google.com/file/d/FILE_ID/view?usp=sharing` | Pratinjau + download       |
| `https://drive.google.com/open?id=FILE_ID`                 | Pratinjau + download       |
| `https://drive.google.com/uc?id=FILE_ID&export=download`   | Pratinjau + download       |
| `https://docs.google.com/document/d/FILE_ID/edit`          | Pratinjau + ekspor PDF     |
| `https://drive.google.com/drive/folders/FOLDER_ID`         | Hanya tombol "Buka di Drive" |

Validasi menolak URL yang bukan milik `drive.google.com` /
`docs.google.com`, sehingga link Dropbox atau URL sembarangan tidak bisa
tersimpan.

> **Penting soal izin berbagi.** Agar pratinjau tampil untuk semua staff, berkas
> di Google Drive harus di-set **"Siapa saja yang memiliki link" → Viewer**.
> Bila berkas masih privat, iframe akan menampilkan permintaan login dari
> Google — itu perilaku Google Drive, bukan kesalahan aplikasi.

---

## Build Produksi

Untuk mengetes hasil build di komputer lokal:

```bash
npm run build
npm start
```

Aplikasi berjalan di <http://localhost:3000> memakai `.env` yang sama.

---

## Deploy ke VPS / Server Dinas

Deployment memakai `docker-compose.prod.yml`, yang menjalankan tiga service:

| Service   | Peran                                                              |
| --------- | ------------------------------------------------------------------ |
| `db`      | PostgreSQL 16 dengan volume persisten                               |
| `migrate` | Job **sekali jalan**: menerapkan migrasi lalu seed, kemudian berhenti |
| `app`     | Aplikasi Next.js, baru start setelah `migrate` selesai sukses       |

Pemisahan `migrate` membuat image aplikasi tetap ramping (±120 MB) karena
Prisma CLI tidak perlu ikut dikirim ke runtime.

### 1. Siapkan server

Pasang Docker dan Docker Compose v2, lalu salin kode aplikasi ke server
(misalnya lewat `git clone` atau `scp`).

### 2. Buat file `.env` produksi

```bash
cp .env.example .env
nano .env
```

Isi dengan nilai produksi — **semua baris di bawah ini wajib diganti**:

```env
# --- Database ---
POSTGRES_USER=sidapur
POSTGRES_PASSWORD=<password-database-yang-kuat>
POSTGRES_DB=sidapur

# PENTING: host-nya `db` (nama service di compose), BUKAN localhost.
# Password harus sama persis dengan POSTGRES_PASSWORD di atas.
DATABASE_URL="postgresql://sidapur:<password-database-yang-kuat>@db:5432/sidapur?schema=public"

# --- NextAuth ---
# Generate dengan: openssl rand -base64 32
NEXTAUTH_SECRET="<secret-acak-baru-khusus-produksi>"

# Alamat publik aplikasi. Wajib sesuai domain/IP asli,
# termasuk https:// bila memakai SSL.
NEXTAUTH_URL="https://sidapur.pupr.go.id"

# --- Admin pertama ---
ADMIN_NAME="Administrator SIDAPUR"
ADMIN_EMAIL="admin@dinaspupr.go.id"
ADMIN_PASSWORD="<password-sementara>"

# Port yang diekspos di server
APP_PORT=3000
```

Tiga kesalahan yang paling sering terjadi saat deploy:

1. `DATABASE_URL` masih memakai `localhost` — di dalam Docker harus `db`.
2. `NEXTAUTH_URL` masih `http://localhost:3000` — login akan gagal
   redirect. Harus domain/IP asli beserta skema (`http://` atau `https://`).
3. `NEXTAUTH_SECRET` masih memakai nilai contoh — **wajib** diganti dengan
   nilai acak baru, karena secret inilah yang menandatangani sesi login.

### 3. Jalankan

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Urutan yang terjadi otomatis:

1. `db` menyala dan menunggu sampai *healthy*.
2. `migrate` menjalankan `prisma migrate deploy` lalu `node dist-seed/seed.js`,
   kemudian container-nya berhenti (status `exited (0)` — ini normal).
3. `app` start dan mulai melayani permintaan.

Pantau prosesnya:

```bash
docker compose -f docker-compose.prod.yml logs -f migrate   # migrasi & seed
docker compose -f docker-compose.prod.yml logs -f app       # aplikasi
docker compose -f docker-compose.prod.yml ps                # status semua service
```

Karena seed bersifat idempotent, service `migrate` aman berjalan ulang pada
setiap deploy — master data tidak akan terduplikasi dan password akun yang
sudah ada tidak akan ditimpa.

### 4. Setelah deploy

- Buka `NEXTAUTH_URL`, login sebagai admin, lalu **segera ganti password**
  (lihat [bagian di atas](#mengganti-password-admin-pertama-kali)).
- Port PostgreSQL sengaja **tidak** diekspos ke internet pada
  `docker-compose.prod.yml`; database hanya bisa diakses dari container app.

### 5. Reverse proxy + HTTPS (disarankan)

Untuk domain resmi dan sertifikat SSL, letakkan Nginx di depan aplikasi:

```nginx
server {
    listen 80;
    server_name sidapur.pupr.go.id;

    location / {
        proxy_pass         http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }
}
```

Lalu pasang sertifikat gratis dengan `certbot --nginx -d sidapur.pupr.go.id`,
dan pastikan `NEXTAUTH_URL` memakai `https://`.

### 6. Update aplikasi

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

Migrasi baru diterapkan otomatis oleh service `migrate` sebelum aplikasi start.
Data lama tetap aman karena tersimpan di volume `sidapur_pgdata`.

---

## Backup & Restore Database

Karena berkas asli ada di Google Drive, yang perlu di-backup hanyalah metadata
di PostgreSQL — ukurannya kecil dan cepat.

**Backup:**

```bash
docker compose -f docker-compose.prod.yml exec -T db \
  pg_dump -U sidapur sidapur > backup-sidapur-$(date +%F).sql
```

**Restore:**

```bash
docker compose -f docker-compose.prod.yml exec -T db \
  psql -U sidapur -d sidapur < backup-sidapur-2026-01-31.sql
```

Disarankan menjadwalkan backup harian lewat `cron`.

---

## Troubleshooting

**`Can't reach database server at localhost:5432`**
Container database belum jalan. Jalankan `docker compose up -d`, lalu cek
`docker compose ps`. Di dalam Docker (produksi), pastikan `DATABASE_URL`
memakai host `db`, bukan `localhost`.

**`NEXTAUTH_SECRET belum diset`**
File `.env` belum dibuat atau `NEXTAUTH_SECRET` masih kosong. Salin dari
`.env.example` dan isi dengan hasil `openssl rand -base64 32`.

**Login berhasil tapi langsung kembali ke halaman login**
Biasanya `NEXTAUTH_URL` tidak cocok dengan alamat yang benar-benar dibuka di
browser. Samakan keduanya (termasuk `http`/`https` dan port), lalu restart
aplikasi.

**Pratinjau Google Drive kosong / minta login**
Izin berbagi berkas masih privat. Ubah menjadi "Siapa saja yang memiliki link"
sebagai Viewer di Google Drive.

**`ADMIN_EMAIL dan ADMIN_PASSWORD wajib diisi`**
Seed dijalankan tanpa kedua variabel tersebut. Isi di `.env` lalu ulangi
`npx prisma db seed`.

**Lupa password admin dan tidak ada admin lain**
Reset lewat Prisma Studio (`npm run db:studio`) tidak memungkinkan karena
password tersimpan sebagai hash. Cara termudah: hapus baris admin di tabel
`users`, lalu jalankan `npx prisma db seed` untuk membuat ulang akun dari
`.env`.

**Ingin mengosongkan seluruh data saat development**

```bash
npm run db:reset
```

⚠️ Perintah ini menghapus semua data, menjalankan ulang migrasi, dan seed.
Jangan pernah dijalankan di server produksi.
