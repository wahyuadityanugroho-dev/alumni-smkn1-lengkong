# Alumni SMKN 1 Lengkong

Aplikasi jejaring alumni: beranda, direktori, chat pribadi dan grup, bursa kerja, event, donasi, notifikasi HP, dan panel admin. Bisa dipasang di layar utama HP (PWA).

Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Prisma 6, MySQL 5.7+/8 atau MariaDB 10.4+.

![Halaman masuk, beranda, direktori, dan chat grup](docs/tampilan.png)

Semua orang, perusahaan, dan rekening di data contoh bersifat fiktif.

## Menjalankan di komputer sendiri

Butuh Node.js 20.9 atau lebih baru dan MySQL yang sedang berjalan.

1. Unduh kodenya, salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL`, `AUTH_SECRET`, dan `SEED_PASSWORD`:

```bash
git clone https://github.com/wahyuadityanugroho-dev/alumni-smkn1-lengkong.git
cd alumni-smkn1-lengkong
cp .env.example .env
```

2. Jalankan:

```bash
npm install
npm run db:deploy   # membuat tabel
npm run db:seed     # mengisi data contoh
npm run dev         # http://localhost:3000
```

Akun contoh ada di akhir keluaran `db:seed`. Kata sandinya adalah nilai `SEED_PASSWORD` di `.env`.
Service worker hanya aktif pada hasil build (`npm run build` lalu `npm start`).

## Deploy

Panduan lengkap untuk aaPanel, termasuk cara memperbarui, backup, dan mengatasi masalah: **[docs/DEPLOY.md](docs/DEPLOY.md)**.

## Notifikasi HP

Tidak perlu layanan berbayar atau pengaturan tambahan: kunci push dibuat otomatis di database saat pertama dipakai. Syaratnya:

- Situs memakai HTTPS dan `APP_URL` di `.env` berisi alamat `https://` yang benar. iPhone menolak notifikasi tanpa ini.
- Server boleh membuat koneksi keluar ke port 443 (layanan push Google, Mozilla, Microsoft, dan Apple).
- Setiap pengguna mengaktifkannya sendiri di menu **Notifikasi**. Di iPhone (iOS 16.4 ke atas), aplikasi harus dipasang ke layar utama dulu.

Bila tabel `PushKey` hilang, kunci baru dibuat dan perangkat berlangganan ulang saat aplikasi dibuka.

| Kejadian | Di aplikasi | Di HP |
| --- | --- | --- |
| Pesan chat baru (kecuali chat yang dibisukan) | Menu Chat | Ya |
| Dimasukkan ke grup, komentar di postingan sendiri | Ya | Ya |
| Donasi diverifikasi atau ditolak | Ya | Ya |
| Event atau kampanye baru (bila admin mencentangnya) | Ya | Ya |
| Pendaftar baru dan bukti donasi baru (untuk admin) | Ya | Ya |
| Suka, akun disetujui | Ya | Tidak |

## Catatan pengelolaan

- **Lupa kata sandi** ditangani admin lewat *Kelola alumni > Atur ulang sandi*, karena aplikasi belum mengirim email.
- **Total donasi** hanya menghitung donasi yang sudah diverifikasi admin.
- **Satu proses Node.** Pembatas percobaan login dan penyalur chat disimpan di memori, jadi jangan aktifkan mode cluster PM2.
- **Admin** bisa lebih dari satu dan haknya sama. Kelola di *Panel admin > Tim admin*. Admin tidak bisa mencabut haknya sendiri, sehingga selalu ada admin tersisa.
- **Chat bersifat pribadi.** Admin tidak memiliki layar untuk membaca percakapan orang lain. Isi pesan tersimpan di database tanpa enkripsi ujung ke ujung.
- **Menambah tema:** tambahkan entri di `src/lib/themes.ts`. `npm test` memeriksa kontras teksnya.
- **Nama sekolah, tahun lulus pertama, dan bidang kerja** diatur di `src/lib/constants.ts`.

## Struktur

| Lokasi | Isi |
| --- | --- |
| `prisma/` | Skema, migrasi, dan data contoh |
| `src/app/(auth)` | Masuk, daftar, status pendaftaran |
| `src/app/(app)` | Halaman anggota dan `admin/` |
| `src/actions/` | Server actions, termasuk pemeriksaan hak akses |
| `src/lib/` | Sesi, validasi, unggah foto, format |
| `src/components/` | Komponen antarmuka |

Tes: `npm test` (membutuhkan database yang sudah dimigrasi).
