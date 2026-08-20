# Panduan Instalasi SIDAPUR di Windows

Panduan memindahkan atau memasang SIDAPUR di laptop/PC Windows baru.

---

## Yang perlu dipahami lebih dulu

SIDAPUR terdiri dari **tiga bagian yang terpisah**, dan hanya dua yang perlu
dipindahkan:

| Bagian | Tersimpan di mana | Perlu dipindah? |
| --- | --- | --- |
| **Kode aplikasi** | GitHub | Tidak — tinggal `git clone` |
| **Berkas dokumen** | Google Drive akun dinas | **Tidak** — sudah di cloud |
| **Catatan dokumen** (metadata, akun pengguna) | PostgreSQL di laptop | **Ya** — lewat backup |
| **Kunci & kata sandi** (`.env`) | File lokal, tidak masuk GitHub | **Ya** — disalin manual |

> **Poin terpenting:** berkas PDF/Word Anda aman di Google Drive dan tidak ikut
> pindah ke mana-mana. Tetapi tanpa database, SIDAPUR di laptop baru tidak tahu
> berkas-berkas itu ada — katalognya kosong, sementara berkasnya menggantung di
> Drive tanpa bisa dibuka lewat aplikasi. Jadi **backup database itu wajib**
> kalau dokumennya sudah terisi.

---

## Ringkasan langkah

```
DI LAPTOP LAMA
  1. Backup database        -> backup-sidapur.sql
  2. Salin file .env

DI LAPTOP BARU
  3. Pasang Node.js, Git, Docker Desktop
  4. git clone
  5. npm install
  6. Tempel .env
  7. docker compose up -d
  8. Restore database (atau migrate + seed bila mulai dari nol)
  9. npm run dev
```

---

## BAGIAN A — Di laptop lama

Lewati bagian ini kalau Anda memang ingin mulai dari nol di laptop baru.

### A1. Backup database

Pastikan Docker Desktop menyala, lalu di folder project:

```powershell
docker compose exec -T db pg_dump -U sidapur sidapur > backup-sidapur.sql
```

Cek hasilnya tidak kosong:

```powershell
Get-Item backup-sidapur.sql | Select-Object Name, Length
```

Ukurannya biasanya puluhan sampai ratusan KB. Kalau `0`, berarti container
database belum jalan — jalankan `docker compose up -d` dulu.

### A2. Salin file `.env`

File ini **tidak ada di GitHub** (memang disengaja, isinya rahasia). Salin
manual dari folder project di laptop lama.

```powershell
notepad .env
```

Salin seluruh isinya, atau salin filenya langsung ke flashdisk.

> **Jangan kirim `.env` lewat WhatsApp, email, atau grup chat.** Isinya memuat
> kunci akses Google Drive dinas dan kata sandi database. Pakai flashdisk, atau
> ketik ulang di laptop baru.

### A3. Bawa dua berkas ini

- `backup-sidapur.sql`
- `.env`

---

## BAGIAN B — Di laptop baru

### B1. Pasang perangkat lunak

| Software | Unduh dari | Catatan |
| --- | --- | --- |
| **Node.js 22 LTS** | <https://nodejs.org> | Pilih installer **LTS**, klik Next sampai selesai |
| **Git** | <https://git-scm.com/download/win> | Sekalian dapat Git Bash |
| **Docker Desktop** | <https://docker.com/products/docker-desktop> | Butuh WSL2, installer akan memandu |

Setelah Docker Desktop terpasang, **buka aplikasinya** dan tunggu sampai pojok
kiri bawah menunjukkan **Engine running** (ikon paus hijau).

Verifikasi di PowerShell:

```powershell
node -v      # harus v22.x atau lebih baru
git --version
docker --version
```

> Kalau muncul pesan soal virtualisasi saat memasang Docker, aktifkan
> **Virtualization / SVM / VT-x** di BIOS.

### B2. Ambil kode

```powershell
git clone https://github.com/frrdnnd/pupr-sidapur.git
cd pupr-sidapur
```

### B3. Pasang dependency

```powershell
npm install
```

Butuh beberapa menit. Peringatan `npm notice New major version of npm` boleh
diabaikan.

### B4. Buat file `.env`

**Kalau membawa `.env` dari laptop lama** — cukup salin filenya ke dalam folder
`pupr-sidapur`, selesai. Lompat ke B5.

**Kalau membuat baru:**

```powershell
Copy-Item .env.example .env
notepad .env
```

Isi nilai-nilai berikut:

```env
# Buat acak dengan perintah di bawah tabel ini
NEXTAUTH_SECRET="<hasil generate>"

# Kredensial admin pertama
ADMIN_EMAIL="admin@sidapur.local"
ADMIN_PASSWORD="<password minimal 8 karakter>"

# Salin apa adanya dari .env laptop lama
GOOGLE_CLIENT_ID="<dari laptop lama>"
GOOGLE_CLIENT_SECRET="<dari laptop lama>"
GOOGLE_REFRESH_TOKEN="<dari laptop lama>"
```

Untuk membuat `NEXTAUTH_SECRET` acak — **jangan pakai `openssl`, itu tidak ada
di Windows.** Pakai Node.js yang sudah terpasang:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

`DATABASE_URL`, `POSTGRES_*`, dan `NEXTAUTH_URL` biarkan apa adanya untuk
pemakaian lokal.

#### Tentang tiga nilai Google

Ketiganya **bisa disalin langsung** dari laptop lama dan akan tetap berfungsi —
tidak terikat ke komputer tertentu, melainkan ke akun Google dinas. Anda **tidak
perlu** mengulang `npm run drive:auth`.

Kalau `.env` lama hilang, barulah otorisasi diulang:

```powershell
npm run drive:auth
```

Prasyaratnya, di Google Cloud Console redirect URI berikut sudah terdaftar
(sudah dilakukan saat pemasangan pertama, jadi biasanya tinggal pakai):

```
http://localhost:5353/oauth2callback
```

Masuklah memakai **akun dinas**, bukan akun pribadi. Kalau ragu, buka tautannya
di jendela penyamaran.

### B5. Nyalakan database

```powershell
docker compose up -d
docker compose ps
```

Tunggu sampai kolom STATUS `sidapur-db` menunjukkan **`Up ... (healthy)`**.
Jangan lanjut selagi masih `starting`.

Pertama kali dijalankan, Docker mengunduh image PostgreSQL (±80 MB).

### B6. Isi database

Pilih **salah satu**.

#### Pilihan 1 — Memulihkan dari backup (dokumen lama ikut terbawa)

```powershell
npx prisma migrate deploy
Get-Content backup-sidapur.sql | docker compose exec -T db psql -U sidapur -d sidapur
```

> Perhatikan: di PowerShell **tidak bisa** memakai tanda `<` seperti di Linux.
> Harus `Get-Content ... |`. Kalau Anda memakai **Git Bash**, barulah
> `psql ... < backup-sidapur.sql` bisa dipakai.

#### Pilihan 2 — Mulai dari nol (database kosong)

```powershell
npx prisma migrate deploy
npx prisma db seed
```

Seed mengisi 3 kategori, 22 jenis dokumen, dan 1 akun admin sesuai `.env`.

> Kalau memilih ini padahal di laptop lama sudah ada dokumen, katalognya akan
> kosong sementara berkasnya tetap ada di Drive — perlu diunggah ulang lewat
> aplikasi agar tercatat.

### B7. Jalankan

```powershell
npm run dev
```

Buka <http://localhost:3000>.

- **Pakai backup:** login dengan akun dan password yang sama seperti di laptop lama
- **Mulai dari nol:** login dengan `ADMIN_EMAIL` / `ADMIN_PASSWORD` dari `.env`

---

## Daftar periksa

Setelah selesai, pastikan semuanya benar:

- [ ] `docker compose ps` → `sidapur-db` berstatus **healthy**
- [ ] `npm run dev` berjalan tanpa error, muncul `✓ Ready`
- [ ] Halaman <http://localhost:3000> menampilkan form login
- [ ] Berhasil login sebagai admin
- [ ] Beranda menampilkan 3 kartu kategori
- [ ] **Kelola Dokumen → + Tambah Dokumen** menampilkan kotak hijau
      *"Berkas akan tersimpan di Google Drive dinas"*
- [ ] Berhasil mengunggah satu PDF percobaan
- [ ] Pratinjau PDF tampil di halaman detail
- [ ] Tombol **Unduh** di daftar dokumen berfungsi
- [ ] Berkas percobaan muncul di Google Drive akun dinas, di dalam
      `SIDAPUR/<kategori>/`

Kalau kotak hijau di langkah keenam tidak muncul dan malah tertulis *"Google
Drive dinas belum diotorisasi"*, berarti `GOOGLE_REFRESH_TOKEN` belum terisi
atau salah salin.

---

## Pemakaian sehari-hari setelah terpasang

Langkah B5 dan B6 hanya sekali. Berikutnya cukup:

```powershell
cd pupr-sidapur
docker compose start
npm run dev
```

Untuk menghentikan: tekan **Ctrl+C** di terminal, lalu `docker compose stop`
bila database juga ingin dimatikan.

Mengambil pembaruan kode dari GitHub:

```powershell
git pull
npm install
npx prisma migrate deploy
```

---

## Masalah yang sering muncul

**`P1001: Can't reach database server at localhost:5432`**
Database belum jalan. Jalankan `docker compose up -d`, tunggu sampai
`docker compose ps` menunjukkan *healthy*, baru ulangi perintahnya.

**`error during connect: ... docker_engine: The system cannot find the file`**
Docker Desktop belum dibuka. Buka aplikasinya, tunggu **Engine running**.

**`NEXTAUTH_SECRET belum diset`**
File `.env` belum ada atau nilainya masih kosong. Ulangi langkah B4.

**Login gagal terus padahal password benar**
Kalau memulihkan dari backup, pastikan memakai password akun di laptop lama —
bukan `ADMIN_PASSWORD` di `.env`. Seed tidak menimpa password akun yang sudah
ada.

**Form tambah dokumen menolak menyimpan**
`GOOGLE_REFRESH_TOKEN` kosong atau kedaluwarsa. Kalau statusnya di Google Cloud
Console masih *Testing*, token memang mati tiap 7 hari — ubah ke
**In production**, lalu ulangi `npm run drive:auth`.

**`redirect_uri_mismatch` saat `npm run drive:auth`**
Redirect URI di Google Cloud Console harus persis
`http://localhost:5353/oauth2callback` — perhatikan portnya 5353, bukan 3000.

**Port 3000 sudah dipakai**
Tutup terminal lama yang masih menjalankan aplikasi, atau jalankan di port lain:

```powershell
npm run dev -- -p 3001
```

Kalau memakai port lain, sesuaikan juga `NEXTAUTH_URL` di `.env` menjadi
`http://localhost:3001`, jika tidak login akan gagal redirect.

---

## Catatan keamanan

- `.env` memuat kunci akses Google Drive dinas. Jangan dibagikan, jangan
  di-commit ke GitHub (sudah dicegah lewat `.gitignore`).
- Ganti `ADMIN_PASSWORD` di `.env` menjadi placeholder setelah password admin
  diubah lewat aplikasi, agar kata sandi asli tidak tersimpan sebagai teks biasa.
- Simpan `backup-sidapur.sql` di tempat aman — isinya memuat seluruh metadata
  dokumen dan hash password pengguna.
- Biasakan backup rutin, tidak hanya saat pindah laptop.
