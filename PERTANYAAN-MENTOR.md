# Pertanyaan untuk Mentor — Rencana Unggah Berkas Langsung ke Google Drive

Dokumen ini dipakai untuk konsultasi sebelum perubahan dikerjakan, supaya
arahnya sudah disetujui dan tidak perlu dibongkar ulang di tengah jalan.

**Cara memakai dokumen ini**

| Bagian | Isi | Kapan dipakai |
| --- | --- | --- |
| 1 | Konteks perubahan | Dibacakan/dikirim lebih dulu |
| 2 | 4 keputusan yang menahan pekerjaan | Wajib dijawab |
| 3 | Pertanyaan lanjutan | Kalau waktunya cukup |
| 4 | Versi pendek untuk chat | Kalau konsultasi lewat WhatsApp |
| 5 | Yang perlu disiapkan dari pihak dinas | Ditinggalkan sebagai catatan |
| 6 | Rencana kalau keputusan diserahkan ke kami | Penutup |

---

## 1. Konteks singkat — apa yang ingin diubah

**Kondisi sekarang.** Admin mengunggah berkas ke Google Drive secara manual,
menyalin tautannya, lalu menempelkannya di form SIDAPUR. Dua langkah, dan
kalau izin berbagi berkasnya lupa diatur, pratinjau di aplikasi tidak tampil.

**Usulan perubahan.** Admin cukup memilih berkas di form SIDAPUR. Aplikasi yang
mengunggahkannya ke Google Drive, mengatur izin berbagi, lalu menyimpan
tautannya sendiri ke database.

```
SEKARANG
  Admin  →  buka Drive  →  unggah  →  atur izin  →  salin tautan  →  tempel di SIDAPUR

USULAN
  Admin  →  pilih berkas di SIDAPUR  →  selesai
                                        (aplikasi yang mengunggah,
                                         mengatur izin, dan menyimpan tautan)
```

**Yang tidak berubah.** Berkas tetap tersimpan di Google Drive, bukan di server
aplikasi. Database tetap hanya menyimpan data teks. Jadi kebutuhan penyimpanan
server dan cara backup tidak berubah.

**Catatan.** Perubahan ini merevisi keputusan **8.1** pada dokumen
*Penjelasan Proyek SIDAPUR* ("menyimpan tautan, bukan mengunggah berkas"), dan
berpotensi menyentuh keputusan **8.4** (autentikasi tanpa login Google).

---

## 1b. Status saat ini — prototipe sudah berjalan

Perubahan ini **sudah dibuatkan prototipenya** dan lolos pemeriksaan tipe data,
ESLint, serta build produksi. Tetapi prototipe itu terpaksa memilih sendiri
jawaban atas sebagian pertanyaan di Bagian 2 — semata-mata supaya bisa
dijalankan, bukan karena sudah diputuskan.

| Pertanyaan | Jawaban sementara di prototipe | Catatan |
| --- | --- | --- |
| **Q1** Drive milik siapa | **Opsi A** — My Drive akun Google masing-masing admin | ⚠ Justru opsi yang paling berisiko untuk arsip kedinasan |
| **Q2** Izin berbagi | Dipaksa "siapa saja yang memiliki tautan bisa melihat" | ⚠ Belum ada persetujuan |
| **Q4** Cara masuk | Untuk bisa mengunggah, admin **wajib masuk memakai akun Google** | ⚠ Berbeda dari usulan "tetap email + kata sandi" |

**Yang perlu disampaikan apa adanya:** ketiga pilihan di atas adalah asumsi
sementara untuk keperluan uji coba, bukan keputusan final. Begitu Q1–Q4
diputuskan, bagian ini akan disesuaikan.

**Yang belum diuji:** jalur unggah ke Google Drive belum pernah dicoba dengan
akun Google sungguhan, karena `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET`
belum tersedia. Yang sudah dipastikan baru bahwa kodenya berhasil dikompilasi —
belum bahwa berkasnya benar-benar sampai ke Drive.

### Q5. Berapa ukuran berkas terbesar yang perlu ditampung?

> **Kalimat siap pakai:**
> "Kira-kira dokumen terbesar yang biasa diunggah berapa ukurannya? Misalnya
> DED atau Master Plan yang banyak gambarnya, atau data GIS."

Prototipe saat ini membatasi **20 MB per berkas**, karena berkas harus melewati
server aplikasi lebih dulu sebelum diteruskan ke Drive. Kalau dokumen DED atau
peta GIS ternyata ratusan MB, cara unggahnya perlu diubah agar berkas dikirim
langsung dari peramban ke Google Drive tanpa melewati server.

---

## 2. Empat keputusan yang menahan pekerjaan

Empat hal ini menentukan strukturnya, jadi mohon diputuskan lebih dulu.

### Q1. Berkas hasil unggahan disimpan di Google Drive milik siapa?

> **Kalimat siap pakai:**
> "Pak/Bu, kalau nanti berkasnya diunggah lewat aplikasi, berkas itu sebaiknya
> masuk ke Drive akun Google siapa — akun Google masing-masing pegawai yang
> mengunggah, atau satu akun Google resmi dinas yang dipakai bersama?"

| Opsi | Cara kerja | Kelebihan | Kekurangan |
| --- | --- | --- | --- |
| **A. Drive tiap pegawai** | Tiap admin menghubungkan akun Google-nya sendiri sekali di menu Profil | Tidak perlu akun baru, langsung bisa dipakai | Kalau pegawai mutasi/pensiun/akun dihapus, dokumennya ikut hilang. Arsip dinas tersebar di banyak akun pribadi |
| **B. Satu akun Google dinas** *(disarankan)* | Dinas menyediakan satu akun Google resmi, dihubungkan sekali oleh admin aplikasi. Semua berkas masuk ke sana | Arsip terkumpul di satu tempat, tetap ada meski pegawai berganti, mudah diserahterimakan | Perlu satu akun Google khusus dan penanggung jawab kata sandinya |
| **C. Drive Bersama (Shared Drive)** | Kalau dinas sudah punya Google Workspace berdomain resmi | Paling ideal: berkas milik organisasi, bukan milik perorangan | Hanya bisa kalau dinas berlangganan Google Workspace |

*Kenapa penting:* opsi A adalah yang paling cepat dibuat, tetapi untuk arsip
kedinasan berisiko — dokumen resmi jadi bergantung pada akun pribadi seseorang.

### Q2. Berkasnya boleh diatur "siapa saja yang punya tautan bisa melihat"?

> **Kalimat siap pakai:**
> "Supaya pegawai lain bisa melihat pratinjau dokumen langsung di aplikasi,
> berkas di Drive perlu diatur minimal 'siapa saja yang memiliki tautan bisa
> melihat'. Apakah itu diizinkan untuk dokumen-dokumen ini, atau ada dokumen
> yang harus benar-benar tertutup?"

| Opsi | Konsekuensi |
| --- | --- |
| **Boleh "siapa saja yang punya tautan"** | Sama seperti perilaku aplikasi sekarang. Pratinjau dan unduhan langsung berfungsi. Risikonya, kalau tautan bocor ke luar, dokumen bisa dibuka siapa pun tanpa login |
| **Harus tertutup** | Berkas tetap privat di Drive; aplikasi yang menyalurkan isinya, dan hanya untuk pengguna yang sudah login. Jauh lebih aman, tetapi perlu waktu pengerjaan tambahan dan bebannya lewat server aplikasi |

### Q3. Apakah dinas mengizinkan dokumen disimpan di layanan cloud pihak ketiga?

> **Kalimat siap pakai:**
> "Apakah ada aturan dinas atau ketentuan dari pusat mengenai penyimpanan
> dokumen kedinasan di layanan luar seperti Google Drive? Kalau ada dokumen
> yang tidak boleh keluar dari server dinas, mohon dibedakan mana yang boleh
> dan mana yang tidak."

*Kenapa penting:* untuk instansi pemerintah ini bisa terkait kebijakan SPBE
atau Pusat Data Nasional. Kalau ternyata tidak diizinkan, seluruh rancangan
penyimpanan harus diganti ke server dinas — lebih baik diketahui sekarang.

### Q4. Bagaimana pegawai menghubungkan akun Google-nya?

> **Kalimat siap pakai:**
> "Untuk masuk ke aplikasi, apakah tetap memakai email dan kata sandi yang
> dibuatkan admin, atau sekalian diganti masuk memakai akun Google?"

| Opsi | Cara kerja |
| --- | --- |
| **Tetap email + kata sandi** *(disarankan)* | Cara masuk tidak berubah. Admin cukup sekali menekan tombol "Hubungkan Google Drive" di menu Profil, setelah itu bisa mengunggah terus tanpa diminta lagi |
| **Masuk memakai akun Google** | Semua pegawai wajib punya akun Google. Kalau akun Google dan akun aplikasinya berbeda alamat email, pegawai tidak bisa masuk |

*Kenapa penting:* dokumen proyek sebelumnya (butir 8.4) sengaja memilih tidak
bergantung pada akun Google untuk masuk, karena belum semua pegawai punya akun
Google kedinasan. Opsi pertama mempertahankan keputusan itu.

---

## 3. Pertanyaan lanjutan

### A. Penyimpanan dan kapasitas

- Apakah dinas sudah punya akun Google resmi untuk arsip ini? Kalau sudah,
  siapa penanggung jawab kata sandi dan verifikasi dua langkahnya?
- Apakah dinas berlangganan Google Workspace berdomain resmi, atau memakai akun
  Gmail biasa? *(Gmail biasa hanya 15 GB dan dipakai bersama Gmail serta Foto.)*
- Perkiraan jumlah dan ukuran dokumen per tahun berapa? Ini untuk memperkirakan
  kapan kapasitas Drive perlu ditambah.
- Berkas di Drive mau ditata seperti apa: satu folder khusus SIDAPUR dengan
  subfolder per kategori dan per tahun, atau cukup satu folder saja?
- Kalau nama dokumen di aplikasi diubah, nama berkas di Drive ikut diubah juga
  atau dibiarkan?

### B. Keamanan dan kebijakan

- Apakah ada dokumen yang bersifat terbatas/rahasia, sehingga perlu pembatasan
  akses per dokumen — tidak semua staf boleh melihat?
- Berapa lama dokumen harus disimpan, dan apakah ada dokumen yang tidak boleh
  dihapus sama sekali?
- Apakah perlu catatan aktivitas (siapa mengunggah, mengubah, dan menghapus apa
  beserta waktunya)? Saat ini aplikasi belum mencatat itu.
- Kalau dokumen dihapus dari aplikasi, berkas di Drive ikut dihapus atau
  dibiarkan tetap ada sebagai arsip?

### C. Alur kerja

- Siapa saja yang berhak mengunggah — hanya admin, atau tiap bidang punya
  operator sendiri?
- Perlukah alur persetujuan sebelum dokumen tampil ke semua pegawai
  (misalnya draf dulu, baru disetujui kepala bidang)?
- Jenis berkas apa saja yang biasa diunggah (PDF, Excel, Word, hasil pindaian),
  dan berapa ukuran terbesar yang pernah ada? *(Rencana batas saat ini 20 MB.)*
- Kalau ada revisi dokumen, versi lamanya perlu disimpan sebagai riwayat, atau
  cukup ditimpa?
- Perkiraan jumlah pengguna aplikasi ini berapa orang?

### D. Operasional dan serah terima

- Aplikasi ini nantinya dijalankan di mana — server dinas, layanan sewa, atau
  komputer kantor?
- Siapa yang akan memelihara sistem ini setelah masa magang selesai, dan
  perlukah dibuatkan buku panduan tersendiri?
- Backup: database dan daftar dokumennya perlu dicadangkan berapa sering, dan
  siapa yang menjalankan?
- Kapan target sistem ini sudah harus bisa didemokan atau dipakai?

---

## 4. Versi pendek untuk chat

Kalau konsultasinya lewat pesan singkat, ini bisa langsung disalin:

> Selamat pagi Pak/Bu, mohon izin bertanya soal SIDAPUR.
>
> Rencananya fitur unggah dokumen mau saya perbaiki: admin cukup memilih
> berkas di aplikasi, lalu aplikasi yang mengunggahkannya sendiri ke Google
> Drive — tidak perlu lagi mengunggah manual dan menyalin tautan.
>
> Sebelum saya kerjakan, ada 4 hal yang perlu saya tanyakan:
>
> 1. Berkasnya sebaiknya masuk ke Drive akun Google masing-masing pegawai, atau
>    ke satu akun Google resmi dinas? *(Saran saya satu akun dinas, supaya
>    arsipnya tidak hilang kalau pegawainya pindah.)*
> 2. Berkas di Drive boleh diatur "siapa saja yang punya tautan bisa melihat"?
>    Itu diperlukan supaya pratinjaunya tampil di aplikasi.
> 3. Apakah ada aturan dinas soal menyimpan dokumen kedinasan di Google Drive?
> 4. Cara masuk aplikasi tetap pakai email dan kata sandi seperti sekarang ya,
>    Pak/Bu? Akun Google-nya hanya dihubungkan sekali untuk keperluan unggah.
>
> Kalau berkenan, saya siapkan penjelasan lengkapnya juga. Terima kasih.

---

## 5. Yang perlu disiapkan dari pihak dinas

Checklist untuk ditinggalkan ke mentor:

- [ ] Satu akun Google resmi dinas (bila memilih opsi B pada Q1), beserta
      penanggung jawabnya
- [ ] Konfirmasi tertulis/lisan bahwa dokumen boleh disimpan di Google Drive
- [ ] Konfirmasi izin berbagi berkas yang diperbolehkan
- [ ] Perkiraan jumlah dokumen per tahun
- [ ] Daftar pegawai yang berhak mengunggah dokumen

---

## 6. Kalau keputusannya diserahkan ke kami

Supaya pekerjaan tidak berhenti menunggu jawaban, ini yang akan dipakai sebagai
rencana awal — dan masih bisa diubah setelah ada arahan:

1. **Penyimpanan:** satu akun Google resmi dinas, dengan satu folder induk
   `SIDAPUR` dan subfolder per kategori.
2. **Izin berbagi:** "siapa saja yang memiliki tautan bisa melihat", sama
   seperti perilaku aplikasi sekarang.
3. **Cara masuk:** tetap email dan kata sandi. Akun Google cukup dihubungkan
   sekali lewat menu Profil, dan koneksinya tersimpan sehingga tidak perlu
   diulang setiap kali masuk.
4. **Batas ukuran berkas:** 20 MB per berkas.
5. **Penghapusan:** menghapus dokumen di aplikasi tidak menghapus berkas di
   Drive, supaya arsip tetap aman dari kesalahan hapus.
