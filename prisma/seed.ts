/**
 * Data contoh untuk uji coba. Semua orang, perusahaan, nomor, dan rekening di sini fiktif.
 * Menolak berjalan bila database sudah berisi akun, kecuali SEED_RESET=true (menghapus semua data).
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { PrismaClient, type DonationStatus, type JobType, type PostCategory } from "@prisma/client";
import bcrypt from "bcryptjs";
import sharp from "sharp";
import { uploadRoot } from "../src/lib/files";
import { DEFAULT_MAJORS } from "./majors";

const db = new PrismaClient();
const HOUR = 3_600_000, DAY = 24 * HOUR;
const ago = (ms: number) => new Date(Date.now() - ms);
/** Tanggal n hari dari sekarang, pada jam tertentu WIB. */
const at = (days: number, hour: number) => {
  const d = new Date(Date.now() + 7 * HOUR + days * DAY);
  d.setUTCHours(hour, 0, 0, 0);
  return new Date(d.getTime() - 7 * HOUR);
};

async function art(kind: string, svg: string) {
  const name = `${kind}/${randomUUID()}.webp`;
  await mkdir(path.join(uploadRoot(), kind), { recursive: true });
  await sharp(Buffer.from(svg)).webp({ quality: 82 }).toFile(path.join(uploadRoot(), name));
  return name;
}
const F = 'font-family="Arial, DejaVu Sans, sans-serif"';
const kopi = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><rect width="1200" height="900" fill="#2b4a3f"/><circle cx="860" cy="430" r="300" fill="#e9b949"/><path d="M660 380h360v150a150 150 0 0 1-150 150h-60a150 150 0 0 1-150-150Z" fill="#fff"/><path d="M1020 420h40a65 65 0 0 1 0 130h-45" fill="none" stroke="#fff" stroke-width="28"/><rect x="620" y="700" width="440" height="24" rx="12" fill="#fff"/><path d="M770 330c-30-45 30-65 0-115M850 330c-30-45 30-65 0-115M930 330c-30-45 30-65 0-115" stroke="#2b4a3f" stroke-width="14" fill="none" stroke-linecap="round"/><g ${F} fill="#fff"><text x="80" y="330" font-size="92" font-weight="700">Kopi</text><text x="80" y="430" font-size="92" font-weight="700">Lereng Wilis</text><text x="80" y="520" font-size="38">Buka setiap hari</text><text x="80" y="572" font-size="38">09.00 sampai 22.00</text></g></svg>`;
const reuni = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640"><rect width="1280" height="640" fill="#143a6d"/><g fill="#f7b917">${Array.from({ length: 11 }, (_, i) => `<path d="M${i * 124 - 20} 0h104l-52 ${90 + (i % 2) * 30}Z" ${i % 3 === 1 ? 'fill="#fff"' : i % 3 === 2 ? 'fill="#b93129"' : ""}/>`).join("")}</g><g ${F} fill="#fff" text-anchor="middle"><text x="640" y="350" font-size="104" font-weight="700">Reuni Akbar</text><text x="640" y="440" font-size="46">Alumni SMKN 1 Lengkong</text></g></svg>`;
const buku = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640"><rect width="1280" height="640" fill="#e4ecf6"/><rect y="520" width="1280" height="120" fill="#96480f"/>${["#1d4f91", "#8a2f3b", "#f7b917", "#1e6b52", "#6a4190", "#2a5c6b", "#1d4f91", "#b93129", "#1e6b52", "#f7b917"].map((c, i) => `<rect x="${190 + i * 90}" y="${190 + ((i * 37) % 90)}" width="78" height="${330 - ((i * 37) % 90)}" rx="6" fill="${c}"/><rect x="${204 + i * 90}" y="${240 + ((i * 37) % 90)}" width="50" height="12" fill="#fff" opacity=".75"/>`).join("")}</svg>`;
const bukti = (n: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1100"><rect width="720" height="1100" fill="#f3f5f7"/><rect x="50" y="70" width="620" height="900" rx="24" fill="#fff"/><circle cx="360" cy="220" r="62" fill="#1a7151"/><path d="m328 222 24 24 44-50" stroke="#fff" stroke-width="13" fill="none"/><g ${F} fill="#17222e" text-anchor="middle"><text x="360" y="350" font-size="34" font-weight="700">Transfer berhasil</text><text x="360" y="440" font-size="58" font-weight="700">Rp${n.toLocaleString("id-ID")}</text><text x="360" y="880" font-size="30" fill="#b93129" font-weight="700">CONTOH, BUKAN BUKTI ASLI</text></g></svg>`;

type P = [name: string, year: number, major: string, job: string | null, company: string | null, industry: string | null, city: string | null, bio: string | null];
const PEOPLE: P[] = [
  ["Bagus Prasetyo", 2012, "TKJ", "Network Engineer", "Nusantara Data Media", "Teknologi Informasi", "Surabaya", "Dulu ketua kelas XII TKJ 1. Senang membantu adik kelas yang ingin belajar jaringan."],
  ["Siti Nur Aini", 2015, "AKL", "Staf Akuntansi", "CV Makmur Jaya Abadi", "Keuangan & Perbankan", "Nganjuk", "Bisa ditanya soal pajak UMKM dan pembukuan sederhana."],
  ["Dimas Kurniawan", 2012, "TKR", "Pemilik bengkel", "Dimas Motor", "Otomotif", "Kertosono", "Bengkel mobil di Kertosono, terbuka untuk siswa yang mencari tempat PKL."],
  ["Rina Wulandari", 2018, "TBS", "Penjahit dan desainer", "Rumah Jahit Rina", "Wirausaha", "Nganjuk", "Menerima jahitan kebaya, seragam, dan baju pesta."],
  ["Eko Santoso", 2010, "TKR", "Supervisor produksi", "PT Karya Baja Mandiri", "Manufaktur", "Sidoarjo", null],
  ["Fitri Handayani", 2018, "TKJ", "Web Developer", "Pekerja lepas", "Teknologi Informasi", "Malang", "Mengerjakan website untuk UMKM. Alumni dapat harga teman."],
  ["Ahmad Fauzi", 2016, "TBSM", "Mekanik senior", "Jaya Motor Service", "Otomotif", "Jombang", null],
  ["Dewi Lestari", 2018, "AKL", "Teller", "Koperasi Sejahtera Bersama", "Keuangan & Perbankan", "Nganjuk", "Hobi bersepeda keliling Lengkong setiap Minggu pagi."],
  ["Yoga Aditya", 2019, "TKJ", "Teknisi IT", "RS Medika Husada", "Kesehatan", "Kediri", null],
  ["Putri Maharani", 2021, "AKL", null, null, "Melanjutkan Kuliah", "Malang", "Mahasiswa S1 Akuntansi. Boleh tanya soal beasiswa."],
  ["Hendra Wijaya", 2009, "TKR", "Kepala gudang", "Logistik Timur Raya", "Logistik & Transportasi", "Surabaya", null],
  ["Lailatul Maghfiroh", 2017, "TBS", "Guru tata busana", "Sekolah kejuruan di Jombang", "Pendidikan", "Jombang", "Mengajar sambil terus belajar pola."],
  ["Rizky Ramadhan", 2020, "TBSM", "Operator produksi", "PT Karya Baja Mandiri", "Manufaktur", "Gresik", null],
  ["Wahyuni Astuti", 2014, "AKL", "Pemilik usaha keripik", "Keripik Tempe Bu Yuni", "Kuliner", "Nganjuk", "Keripik tempe dan pisang, kirim ke seluruh Jawa Timur."],
  ["Arif Hidayat", 2018, "TKJ", "Pemilik kedai", "Kopi Lereng Wilis", "Kuliner", "Nganjuk", "Mampir ngopi, teman SMK dapat bonus gorengan."],
  ["Novi Rahmawati", 2022, "TBS", "Operator jahit", "Konveksi Berkah", "Manufaktur", "Kediri", null],
  ["Joko Susilo", 2008, "TKR", "Pegawai negeri", "Dinas di Kabupaten Nganjuk", "Pemerintahan & TNI/Polri", "Nganjuk", "Angkatan lama, siap membantu panitia reuni."],
  ["Intan Permatasari", 2023, "TKJ", "Admin media sosial", "Toko Batik Anjuk", "Media & Kreatif", "Nganjuk", null],
  ["Galih Pratama", 2016, "TKJ", "Petani hidroponik", "Kebun Hijau Lengkong", "Pertanian & Peternakan", "Nganjuk", "Dari kabel jaringan ke kebun selada."],
  ["Mega Puspita", 2012, "AKL", "Manajer toko", "Swalayan Barokah", "Perdagangan & Ritel", "Jombang", null],
];
const PENDING: [string, number, string, string | null][] = [
  ["Andi Setiawan", 2017, "TKJ", "Kelas XII TKJ 2, wali kelas Bu Endang"],
  ["Nurul Hidayah", 2020, "AKL", "NISN bisa saya kirim lewat WhatsApp"],
  ["Toni Firmansyah", 2013, "TBSM", null],
];

async function main() {
  const password = process.env.SEED_PASSWORD ?? "";
  if (password.length < 8) throw new Error("Isi SEED_PASSWORD di .env (minimal 8 karakter) untuk akun contoh.");
  // Akun contoh mencakup admin, jadi tidak boleh masuk ke situs yang sudah dipublikasikan.
  if (process.env.APP_URL?.startsWith("https://")) throw new Error("Seed ditolak karena APP_URL memakai https. Data contoh hanya untuk komputer sendiri.");
  if (await db.user.count()) {
    if (process.env.SEED_RESET !== "true") throw new Error("Database sudah berisi akun. Seed dibatalkan agar data tidak rusak.\nUntuk MENGHAPUS SEMUA DATA lalu mengisi ulang contoh, jalankan dengan SEED_RESET=true.");
    if (process.env.NODE_ENV === "production") throw new Error("SEED_RESET ditolak karena NODE_ENV=production.");
    await db.conversation.deleteMany(); await db.donation.deleteMany(); await db.campaign.deleteMany(); await db.event.deleteMany(); await db.user.deleteMany();
  }
  const passwordHash = await bcrypt.hash(password, 11);
  for (const m of DEFAULT_MAJORS) await db.major.upsert({ where: { code: m.code }, update: {}, create: m });
  const majorId = Object.fromEntries((await db.major.findMany()).map((m) => [m.code, m.id]));
  const mail = (n: string) => n.toLowerCase().replace(/[^a-z]+/g, ".") + "@contoh.test";

  const admin = await db.user.create({ data: { name: "Sri Wahyuningsih", email: "admin@contoh.test", passwordHash, role: "ADMIN", status: "APPROVED", graduationYear: 2011, majorId: majorId.AKL, jobTitle: "Sekretaris ikatan alumni", city: "Nganjuk", bio: "Pengurus alumni. Hubungi saya bila akun belum aktif." } });
  const u: string[] = [];
  for (const [i, [name, graduationYear, m, jobTitle, company, industry, city, bio]] of PEOPLE.entries()) {
    const row = await db.user.create({ data: { name, email: mail(name), passwordHash, status: "APPROVED", graduationYear, majorId: majorId[m], jobTitle, company, industry, city, bio, whatsapp: `62800000000${String(i).padStart(2, "0")}`, createdAt: ago((60 - i) * DAY) } });
    u.push(row.id);
  }
  for (const [i, [name, graduationYear, m, verificationNote]] of PENDING.entries())
    await db.user.create({ data: { name, email: mail(name), passwordHash, graduationYear, majorId: majorId[m], verificationNote, createdAt: ago((i + 1) * 5 * HOUR) } });

  const kopiImg = await art("post", kopi);
  const posts: { by: number; cat: PostCategory; h: number; text: string; image?: string; likes: number; comments: [number, string][] }[] = [
    { by: 14, cat: "BISNIS", h: 2, text: "Alhamdulillah, kedai Kopi Lereng Wilis resmi buka minggu ini.\n\nTeman-teman alumni yang mampir cukup sebut angkatan, nanti ada bonus gorengan hangat. Tempatnya cukup untuk kumpul 20 orang, cocok buat rapat reuni.", image: kopiImg, likes: 14, comments: [[7, "Selamat, Rif! Sabtu sore saya ke sana dengan anak-anak AKL 2018."], [5, "Butuh website atau menu digital, kabari ya. Harga teman."], [16, "Mantap. Rapat panitia berikutnya di sini saja."]] },
    { by: 0, cat: "DISKUSI", h: 7, text: "Mau tanya pendapat teman-teman: sertifikasi apa yang paling membantu saat pertama kali melamar kerja?\n\nSaya diminta mengisi sesi berbagi untuk siswa TKJ dan ingin membawa jawaban dari berbagai jurusan, bukan cuma dari pengalaman saya.", likes: 9, comments: [[8, "Di rumah sakit tempat saya, sertifikat jaringan dasar sudah jadi nilai tambah."], [4, "Untuk pabrik, sertifikat K3 dan SIM sering ditanyakan."]] },
    { by: 9, cat: "KABAR", h: 22, text: "Lolos beasiswa sampai lulus! Terima kasih Kak Siti yang dulu membantu saya menyiapkan berkas. Adik kelas yang mau daftar tahun depan, silakan kirim pesan. Saya simpan daftar dokumennya.", likes: 17, comments: [[1, "Ikut bangga, Put. Semangat kuliahnya!"], [11, "Boleh saya bagikan ke murid saya?"]] },
    { by: 2, cat: "KABAR", h: 30, text: "Bengkel saya menerima 3 siswa PKL dari jurusan TKR mulai bulan depan. Kalau ada guru atau orang tua yang butuh info, silakan hubungi saya.", likes: 11, comments: [[16, "Nanti saya sampaikan ke pihak sekolah, Mas Dimas."]] },
    { by: 13, cat: "BISNIS", h: 49, text: "Keripik tempe siap kirim. Kemasan 250 gram Rp18.000, beli 10 gratis 1. Bisa juga untuk oleh-oleh rapat atau hajatan.", likes: 6, comments: [[19, "Mbak Yuni, bisa titip jual di toko saya di Jombang? Saya kirim pesan ya."]] },
    { by: 18, cat: "KABAR", h: 74, text: "Panen selada pertama tahun ini. Dulu praktik crimping kabel, sekarang praktik merawat akar. Yang ingin belajar hidroponik di lahan sempit, kebun saya terbuka setiap Sabtu pagi.", likes: 13, comments: [] },
    { by: 3, cat: "DISKUSI", h: 100, text: "Panitia reuni sedang membahas kaus angkatan. Lebih suka satu warna untuk semua, atau setiap angkatan punya warna sendiri?", likes: 8, comments: [[14, "Warna per angkatan, biar gampang cari teman."], [7, "Setuju per angkatan."], [6, "Satu warna saja supaya murah, nama angkatan di punggung."]] },
    { by: 16, cat: "KABAR", h: 130, text: "Terima kasih untuk 12 alumni yang ikut kerja bakti merapikan taman depan sekolah hari Minggu kemarin.", likes: 15, comments: [] },
    { by: 1, cat: "DISKUSI", h: 160, text: "Banyak teman punya usaha kecil tetapi uang usaha dan uang rumah masih tercampur. Kalau ada yang berminat, saya mau buat kelas pembukuan sederhana lewat Zoom. Gratis untuk alumni.", likes: 12, comments: [[13, "Saya ikut, Mbak. Ini masalah saya setiap bulan."], [3, "Daftar satu."]] },
    { by: 5, cat: "BISNIS", h: 200, text: "Buka jasa pembuatan website profil usaha dan toko online. Tiga alumni pertama saya bantu gratis domain setahun.", likes: 5, comments: [] },
    { by: 10, cat: "KABAR", h: 260, text: "Genap 10 tahun bekerja di bidang gudang. Mulai dari helper, sekarang memimpin tim berisi 24 orang. Pelan-pelan yang penting jalan terus.", likes: 16, comments: [[12, "Inspiratif, Pak Hendra."]] },
    { by: 17, cat: "KABAR", h: 330, text: "Halo kakak-kakak alumni, saya Intan lulusan 2023. Baru bergabung, salam kenal semuanya!", likes: 10, comments: [[0, "Selamat datang, Intan!"], [18, "Salam kenal dari TKJ 2016."]] },
  ];
  for (const p of posts)
    await db.post.create({ data: {
      authorId: u[p.by], category: p.cat, content: p.text, image: p.image, createdAt: ago(p.h * HOUR),
      likes: { create: Array.from({ length: p.likes }, (_, i) => ({ userId: u[(p.by + 1 + i) % u.length] })) },
      comments: { create: p.comments.map(([by, content], i) => ({ authorId: u[by], content, createdAt: ago(p.h * HOUR * (0.8 - i * 0.2)) })) },
    } });

  const wa = "6280000000000";
  const jobs: [number, string, string, string, JobType, number | null, number | null, string, number][] = [
    [0, "Teknisi Jaringan Lapangan", "Nusantara Data Media", "Surabaya", "FULL_TIME", 4_500_000, 5_500_000, "Memasang dan merawat jaringan pelanggan di area Surabaya dan Sidoarjo.\n\nSyarat:\n- Lulusan SMK TKJ, lulusan baru boleh melamar\n- Memahami dasar MikroTik dan fiber optik\n- Memiliki SIM C\n\nDisediakan pelatihan dua minggu dan motor operasional.", 8],
    [2, "Mekanik Mobil", "Dimas Motor", "Kertosono, Nganjuk", "FULL_TIME", 2_500_000, 3_500_000, "Dibutuhkan mekanik untuk servis berkala dan tune up. Diutamakan lulusan TKR yang jujur dan mau belajar. Makan siang disediakan.", 28],
    [5, "Desainer UI untuk Website UMKM", "Proyek lepas Fitri", "Remote", "FREELANCE", 1_500_000, 3_000_000, "Mencari rekan desain untuk 3 website UMKM. Pengerjaan sekitar tiga minggu, bayaran per proyek. Kirim contoh karya, tidak harus pernah bekerja di agensi.", 52],
    [17, "Admin Toko Online", "Toko Batik Anjuk", "Remote", "REMOTE", 2_000_000, null, "Membalas chat pembeli, memperbarui stok, dan mencatat pesanan. Jam kerja 08.00 sampai 16.00 dari rumah, wajib punya laptop dan internet stabil.", 75],
    [1, "Magang Akuntansi", "CV Makmur Jaya Abadi", "Nganjuk", "MAGANG", null, null, "Program magang tiga bulan untuk lulusan AKL. Belajar input jurnal, rekonsiliasi kas, dan laporan pajak bulanan. Ada uang saku dan sertifikat.", 98],
    [15, "Operator Jahit", "Konveksi Berkah", "Kediri", "FULL_TIME", 2_400_000, 3_200_000, "Menjahit kemeja dan seragam sekolah. Sistem gaji pokok ditambah borongan. Tersedia mes untuk karyawan dari luar kota.", 150],
  ];
  for (const [by, title, company, location, type, salaryMin, salaryMax, description, h] of jobs)
    await db.job.create({ data: { posterId: u[by], title, company, location, type, salaryMin, salaryMax, description, applyWhatsapp: wa, createdAt: ago(h * HOUR) } });

  const events: [string, string, Date, Date | null, string, string | null, number | null, string | null, number][] = [
    ["Reuni Akbar Alumni SMKN 1 Lengkong", "Temu kangen semua angkatan. Ada panggung musik, bazar usaha alumni, dan penyerahan beasiswa.\n\nSilakan ajak keluarga. Peserta yang membuka stan bazar harap menghubungi panitia paling lambat dua minggu sebelum acara.", at(32, 8), at(32, 15), "Halaman SMKN 1 Lengkong", null, 300, await art("event", reuni), 17],
    ["Kelas Pembukuan untuk Usaha Kecil", "Siti Nur Aini (AKL 2015) memandu cara memisahkan uang usaha dan uang rumah, mencatat kas harian, dan membaca untung rugi. Siapkan buku tulis dan catatan belanja minggu terakhir.", at(11, 19), at(11, 21), "Online lewat Zoom", "https://example.com/kelas-pembukuan", 50, null, 9],
    ["Berbagi Karier untuk Siswa Kelas XII", "Lima alumni dari berbagai jurusan bercerita tentang pekerjaan mereka dan menjawab pertanyaan siswa.", at(19, 9), at(19, 12), "Aula SMKN 1 Lengkong", null, 12, null, 12],
    ["Kerja Bakti Taman Sekolah", "Merapikan taman depan dan mengecat pagar bersama.", at(-6, 7), at(-6, 11), "SMKN 1 Lengkong", null, null, null, 12],
  ];
  for (const [title, description, startsAt, endsAt, location, onlineUrl, quota, cover, n] of events)
    await db.event.create({ data: { createdById: admin.id, title, description, startsAt, endsAt, location, onlineUrl, quota, cover, rsvps: { create: u.slice(0, n).map((userId) => ({ userId })) } } });

  const bank = { bankName: "Bank Contoh", accountNumber: "0000 0000 0000", accountHolder: "Ikatan Alumni (contoh)" };
  const c1 = await db.campaign.create({ data: { createdById: admin.id, ...bank, title: "Beasiswa untuk 10 Siswa Kurang Mampu", description: "Dana dipakai untuk biaya praktik, seragam, dan transportasi 10 siswa selama satu semester.\n\nPenerima dipilih bersama guru BK. Laporan penggunaan dana akan dibagikan di beranda setiap bulan.", target: 25_000_000, deadline: at(45, 23), cover: await art("campaign", buku) } });
  const c2 = await db.campaign.create({ data: { createdById: admin.id, ...bank, title: "Perbaikan Mushola Sekolah", description: "Mengganti atap yang bocor dan menambah tempat wudu. Pengerjaan direncanakan saat libur semester.", target: 15_000_000 } });
  const c3 = await db.campaign.create({ data: { createdById: admin.id, ...bank, title: "Bantuan Banjir untuk Keluarga Alumni", description: "Bantuan sembako dan perlengkapan sekolah untuk enam keluarga alumni. Dana sudah disalurkan seluruhnya.", target: 6_000_000, isOpen: false } });
  const donations: [string, number, number, DonationStatus, string | null, boolean, number][] = [
    [c1.id, 0, 2_500_000, "VERIFIED", "Semoga adik-adik semangat sekolahnya.", false, 90], [c1.id, 10, 5_000_000, "VERIFIED", null, false, 80], [c1.id, 4, 1_000_000, "VERIFIED", "Dari keluarga TKR 2010", false, 70], [c1.id, 19, 3_000_000, "VERIFIED", null, true, 40], [c1.id, 13, 750_000, "VERIFIED", "Rezeki dari keripik", false, 20],
    [c2.id, 16, 1_500_000, "VERIFIED", null, false, 60], [c2.id, 11, 500_000, "VERIFIED", "Semoga berkah", false, 30],
    [c3.id, 2, 3_500_000, "VERIFIED", null, false, 700], [c3.id, 0, 2_750_000, "VERIFIED", null, false, 690],
    [c1.id, 14, 500_000, "PENDING", "Sebagian hasil minggu pertama kedai", false, 3], [c2.id, 7, 250_000, "PENDING", null, true, 9],
    [c1.id, 6, 200_000, "REJECTED", null, false, 50],
  ];
  for (const [campaignId, by, amount, status, message, isAnonymous, h] of donations)
    await db.donation.create({ data: { campaignId, userId: u[by], amount, status, message, isAnonymous, proof: await art("proof", bukti(amount)), createdAt: ago(h * HOUR), ...(status !== "PENDING" && { verifiedById: admin.id, verifiedAt: ago((h - 1) * HOUR) }), ...(status === "REJECTED" && { rejectReason: "Foto bukti terpotong, nominal tidak terbaca. Silakan kirim ulang." }) } });

  // Chat contoh: [pengirim, jam yang lalu, isi]. Dua pesan terakhir sengaja belum dibaca Bagus.
  const chat = async (group: string | null, members: string[], lines: [string, number, string][], unreadHours = 0) => {
    const c = await db.conversation.create({ data: {
      isGroup: Boolean(group), name: group, directKey: group ? null : [...members].sort().join(":"), lastMessageAt: ago(lines.at(-1)![1] * HOUR),
      members: { create: members.map((userId, i) => ({ userId, isAdmin: Boolean(group) && i === 0, joinedAt: ago(400 * HOUR), lastReadAt: userId === u[0] && unreadHours ? ago(unreadHours * HOUR) : new Date() })) },
    } });
    await db.message.createMany({ data: lines.map(([senderId, h, content]) => ({ conversationId: c.id, senderId, content, createdAt: ago(h * HOUR) })) });
  };
  await chat(null, [u[0], u[14]], [
    [u[14], 27, "Mas Bagus, minggu depan jadi mampir ke kedai?"], [u[0], 26.5, "Jadi, Rif. Sabtu sore ya, sekalian bahas jaringan wifi kedaimu."],
    [u[14], 26.4, "Siap. Routernya sudah saya beli, tinggal dipasang."], [u[0], 26, "Bagus. Nanti saya bawa kabel dan tang crimping."],
    [u[14], 0.6, "Mas, kalau hari Minggu bisa tidak? Sabtu ada rombongan reuni."], [u[14], 0.5, "Nanti saya siapkan kopi susu gratis."]], 1);
  await chat("Alumni TKJ dan AKL 2012", [u[0], u[2], u[19]], [
    [u[2], 52, "Akhirnya ada grup angkatan juga."], [u[19], 51, "Hadir! Siapa lagi yang belum masuk?"],
    [u[0], 50, "Coba ajak yang lain. Target kita minimal 20 orang datang reuni."], [u[2], 5, "Saya bisa pinjamkan mobil bak untuk angkut perlengkapan."]], 6);
  await chat("Panitia Reuni Akbar", [admin.id, u[16], u[0], u[14], u[3]], [
    [admin.id, 80, "Selamat datang panitia. Rapat pertama kita bahas pembagian tugas."], [u[16], 79, "Saya pegang perizinan tempat."],
    [u[3], 78, "Kaus biar saya yang urus."], [admin.id, 30, "Terima kasih. Anggaran saya kirim besok malam."]]);
  await chat(null, [u[1], u[0]], [[u[0], 101, "Mbak Siti, ada lowongan magang akuntansi untuk adik saya?"], [u[1], 99, "Ada, baru saya pasang di Bursa kerja. Suruh kirim CV ya."]]);

  console.log("Data contoh siap. Masuk dengan admin@contoh.test atau bagus.prasetyo@contoh.test, kata sandi sesuai SEED_PASSWORD di .env.");
}
main().catch((e) => { console.error(e.message ?? e); process.exitCode = 1; }).finally(() => db.$disconnect());
