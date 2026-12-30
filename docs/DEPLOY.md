# Deploy ke aaPanel

Panduan ini memasang aplikasi di VPS dengan aaPanel, Nginx, dan MySQL.

## Yang perlu disiapkan

- VPS Linux dengan aaPanel. RAM 2 GB atau lebih disarankan karena proses build cukup berat.
- Domain atau subdomain yang sudah diarahkan ke IP server, misalnya `alumni.domain-anda.sch.id`.
- Dari **App Store** aaPanel: **Nginx**, **MySQL 5.7/8** atau **MariaDB 10.4+**, dan **Node.js version manager** dengan Node.js 22 (minimal 20.9).
- `git` di server. Bila belum ada: `apt install git` atau `yum install git`.

## 1. Buat database

Buka **Databases > Add DB**. Beri nama `alumni_smkn1lengkong`, pilih charset `utf8mb4`, lalu catat pengguna dan kata sandinya.

## 2. Ambil kode

Buka **Terminal** aaPanel:

```bash
cd /www/wwwroot
git clone https://github.com/wahyuadityanugroho-dev/alumni-smkn1-lengkong.git alumni
cd alumni
cp .env.example .env
chmod 600 .env
```

## 3. Isi konfigurasi

Edit `/www/wwwroot/alumni/.env` lewat menu **Files**:

| Nama | Isi |
| --- | --- |
| `DATABASE_URL` | `mysql://PENGGUNA:KATA_SANDI@127.0.0.1:3306/alumni_smkn1lengkong`. Karakter khusus pada kata sandi harus di-encode, misalnya `@` menjadi `%40`. |
| `AUTH_SECRET` | Hasil perintah `openssl rand -base64 48` |
| `APP_URL` | Domain lengkap, misalnya `https://alumni.domain-anda.sch.id` |
| `UPLOAD_DIR` | `/www/alumni-uploads`, sengaja di luar folder kode |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Akun admin pertama. Kata sandi minimal 8 karakter. |
| `SEED_PASSWORD` | Biarkan kosong |

Jangan pernah mengunggah berkas `.env` ke GitHub.

## 4. Pasang dan build

```bash
cd /www/wwwroot/alumni
npm ci
npm run db:deploy
npm run admin:create
npm run build
mkdir -p /www/alumni-uploads
chown -R www:www /www/wwwroot/alumni /www/alumni-uploads
```

Jangan jalankan `npm run db:seed` di server. Isinya orang dan rekening fiktif.

## 5. Jalankan sebagai Node Project

Buka **Website > Node Project > Add Node project**:

- **Path:** `/www/wwwroot/alumni`
- **Run opt / perintah:** `start`
- **Port:** `3000`
- **User:** `www`
- **Node version:** 22

Bila port 3000 sudah terpakai, isi port lain dan tambahkan environment `PORT=3010` pada proyek, bukan di `.env`.

Jalankan **satu proses saja**. Jangan aktifkan mode cluster PM2, karena chat langsung memakai memori proses tersebut.

## 6. Domain dan SSL

1. Di pengaturan proyek, tambahkan domain lalu aktifkan **External mapping**.
2. Buka **SSL > Let's Encrypt**, terbitkan sertifikat, lalu aktifkan **Force HTTPS**.
3. Pada konfigurasi Nginx situs, pastikan ada `client_max_body_size 10m;` agar foto bisa diunggah.

HTTPS wajib. Tanpa HTTPS, login di produksi, pemasangan aplikasi di HP, dan notifikasi tidak berfungsi.

## 7. Langkah pertama setelah tayang

1. Masuk dengan akun admin dari `.env`, lalu hapus nilai `ADMIN_PASSWORD` dari `.env`.
2. Sesuaikan daftar jurusan di **Panel admin > Jurusan**.
3. Atur logo, tema, dan halaman masuk di **Panel admin > Tampilan**.
4. Tambah admin lain di **Panel admin > Tim admin**.
5. Aktifkan notifikasi di menu **Notifikasi**, lalu tekan **Kirim notifikasi percobaan**.

## Memperbarui aplikasi

Buat backup dulu, lalu:

```bash
cd /www/wwwroot/alumni
git config --global --add safe.directory /www/wwwroot/alumni
git pull
npm ci
npm run db:deploy
npm run build
chown -R www:www /www/wwwroot/alumni
```

Setelah itu tekan **Restart** pada Node Project.

## Backup

Cadangkan tiga hal: database MySQL, folder `/www/alumni-uploads`, dan berkas `.env`. Database dan folder bisa dijadwalkan lewat menu **Cron** aaPanel.

## Mengatasi masalah

| Gejala | Yang diperiksa |
| --- | --- |
| `502 Bad Gateway` | Lihat **Log** Node Project. Pastikan proyek berjalan dan port-nya sama dengan yang dipetakan. |
| `AUTH_SECRET belum diisi` | Isi `AUTH_SECRET` minimal 32 karakter, lalu restart. |
| Build berhenti dengan `Killed` | RAM habis. Tambahkan swap lewat **App Store > Linux Tools**, lalu ulangi build. |
| Tidak bisa terhubung ke database | Periksa `DATABASE_URL` dan encode karakter khusus pada kata sandi. |
| Login selalu kembali ke halaman masuk | Buka situs lewat `https://`, bukan `http://` atau IP. |
| Formulir gagal dikirim | `APP_URL` harus sama persis dengan domain yang dibuka. Setelah diubah, build ulang lalu restart. |
| Foto gagal diunggah | Periksa `client_max_body_size` dan pemilik folder `UPLOAD_DIR` (`www`). |
| Pesan chat muncul terlambat | Tambahkan `proxy_buffering off;` dan `proxy_read_timeout 120s;` pada blok `location` proyek. |
| Notifikasi tidak masuk | Pastikan HTTPS aktif, `APP_URL` benar, dan server boleh membuat koneksi keluar ke port 443. Di iPhone, pasang aplikasi ke layar utama dulu. |
