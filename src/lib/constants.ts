export const SCHOOL = {
  name: "SMKN 1 Lengkong",
  appName: "Alumni SMKN 1 Lengkong",
  region: "Lengkong, Nganjuk",
  /** Batas bawah pilihan tahun lulus. Sesuaikan dengan angkatan pertama sekolah. */
  firstGraduationYear: 2000,
};

export const POST_CATEGORIES = {
  KABAR: "Kabar Alumni",
  DISKUSI: "Diskusi",
  BISNIS: "Bisnis Alumni",
} as const;

export const JOB_TYPES = {
  FULL_TIME: "Full-time",
  FREELANCE: "Freelance",
  REMOTE: "Remote",
  MAGANG: "Magang",
} as const;

export const USER_STATUS = {
  PENDING: "Menunggu verifikasi",
  APPROVED: "Aktif",
  REJECTED: "Ditolak",
  SUSPENDED: "Diblokir",
} as const;

export const DONATION_STATUS = {
  PENDING: "Menunggu verifikasi",
  VERIFIED: "Terverifikasi",
  REJECTED: "Ditolak",
} as const;

export const INDUSTRIES = [
  "Administrasi & Perkantoran",
  "Kesehatan",
  "Keuangan & Perbankan",
  "Kuliner",
  "Logistik & Transportasi",
  "Manufaktur",
  "Media & Kreatif",
  "Otomotif",
  "Pemerintahan & TNI/Polri",
  "Pendidikan",
  "Perdagangan & Ritel",
  "Pertanian & Peternakan",
  "Teknologi Informasi",
  "Wirausaha",
  "Melanjutkan Kuliah",
  "Lainnya",
];

export const DIRECTORY_PAGE_SIZE = 24;
export const FEED_PAGE_SIZE = 10;
export const MAX_RUPIAH = 2_000_000_000;

export type PostCategoryKey = keyof typeof POST_CATEGORIES;
export type JobTypeKey = keyof typeof JOB_TYPES;
