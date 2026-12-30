import { z } from "zod";
import { INDUSTRIES, MAX_RUPIAH, SCHOOL } from "./constants";
import { normalizeWhatsapp, parseWib } from "./format";
import { LOGIN_LAYOUTS, THEMES } from "./themes";

const text = (label: string, max: number, min = 1) =>
  z
    .string({ error: `${label} wajib diisi` })
    .trim()
    .min(1, `${label} wajib diisi`)
    .min(min, `${label} minimal ${min} karakter`)
    .max(max, `${label} maksimal ${max} karakter`);

const optional = (label: string, max: number) =>
  z.string().trim().max(max, `${label} maksimal ${max} karakter`).optional().transform((v) => v || null);

const whatsapp = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (!v?.trim()) return null;
    const n = normalizeWhatsapp(v);
    if (!n) ctx.addIssue({ code: "custom", message: "Nomor WhatsApp tidak dikenali. Contoh: 081234567890" });
    return n;
  });

/** Hanya http(s): mencegah tautan javascript: atau skema lain. */
const url = (label: string) =>
  z
    .string()
    .optional()
    .transform((v, ctx) => {
      const raw = v?.trim();
      if (!raw) return null;
      try {
        const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
        if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".") || u.href.length > 190) throw 0;
        return u.href;
      } catch {
        ctx.addIssue({ code: "custom", message: `${label} harus berupa alamat web yang benar` });
        return null;
      }
    });

const digits = (v: unknown) => (typeof v === "string" ? v.replace(/[^\d]/g, "") : v);
const rupiahField = (label: string, min: number) =>
  z.preprocess(
    digits,
    z
      .string()
      .min(1, `${label} wajib diisi`)
      .transform(Number)
      .pipe(
        z
          .number()
          .min(min, `${label} minimal Rp${min.toLocaleString("id-ID")}`)
          .max(MAX_RUPIAH, `${label} terlalu besar`),
      ),
  );
const optionalNumber = (label: string, max: number) =>
  z.preprocess(
    digits,
    z
      .string()
      .optional()
      .transform((v) => (v ? Number(v) : null))
      .refine((v) => v === null || (v > 0 && v <= max), `${label} tidak wajar`),
  );

const wibDate = (label: string) =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/, `${label} wajib diisi`)
    .transform(parseWib)
    .refine((d) => !isNaN(d.getTime()), `${label} tidak benar`);
const optionalWibDate = (label: string) =>
  z.preprocess((v) => (v === "" ? undefined : v), wibDate(label).optional()).transform((v) => v ?? null);

const checkbox = z.preprocess((v) => v === "on" || v === "true", z.boolean());
// bcrypt hanya membaca 72 byte pertama.
const password = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter")
  .refine((v) => new TextEncoder().encode(v).length <= 72, "Kata sandi terlalu panjang");
const email = z.string().trim().toLowerCase().max(190).pipe(z.email("Format email belum benar"));

const identity = {
  name: text("Nama lengkap", 100, 3),
  graduationYear: z.coerce
    .number({ error: "Pilih tahun lulus" })
    .int()
    .min(SCHOOL.firstGraduationYear, "Pilih tahun lulus")
    .max(new Date().getFullYear() + 1, "Pilih tahun lulus"),
  majorId: text("Jurusan", 40),
};

export const registerSchema = z.object({
  ...identity,
  email,
  password,
  whatsapp,
  verificationNote: optional("Keterangan", 500),
});

export const loginSchema = z.object({ email, password: z.string().min(1, "Kata sandi wajib diisi").max(200) });

export const profileSchema = z.object({
  ...identity,
  jobTitle: optional("Pekerjaan", 100),
  company: optional("Perusahaan", 100),
  industry: z
    .string()
    .optional()
    .transform((v) => (v && INDUSTRIES.includes(v) ? v : null)),
  city: optional("Kota", 80),
  bio: optional("Bio", 500),
  whatsapp,
  showWhatsapp: checkbox,
  linkedin: url("Tautan LinkedIn"),
});

export const passwordSchema = z
  .object({ current: z.string().min(1, "Masukkan kata sandi saat ini"), password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Kata sandi baru tidak sama" });

export const postSchema = z.object({
  content: text("Isi postingan", 3000),
  category: z.enum(["KABAR", "DISKUSI", "BISNIS"]),
});
export const commentSchema = text("Komentar", 1000);

export const jobSchema = z
  .object({
    title: text("Nama posisi", 120, 3),
    company: text("Perusahaan", 120, 2),
    location: text("Lokasi", 120, 2),
    type: z.enum(["FULL_TIME", "FREELANCE", "REMOTE", "MAGANG"], { error: "Pilih tipe kerja" }),
    salaryMin: optionalNumber("Gaji minimum", MAX_RUPIAH),
    salaryMax: optionalNumber("Gaji maksimum", MAX_RUPIAH),
    description: text("Deskripsi", 5000, 20),
    applyUrl: url("Tautan lamaran"),
    applyWhatsapp: whatsapp,
  })
  .refine((v) => !v.salaryMin || !v.salaryMax || v.salaryMax >= v.salaryMin, {
    path: ["salaryMax"],
    message: "Gaji maksimum harus lebih besar dari minimum",
  })
  .refine((v) => v.applyUrl || v.applyWhatsapp, {
    path: ["applyWhatsapp"],
    message: "Isi nomor WhatsApp atau tautan lamaran, minimal salah satu",
  });

export const eventSchema = z
  .object({
    title: text("Nama acara", 150, 5),
    description: text("Deskripsi", 5000, 10),
    startsAt: wibDate("Waktu mulai"),
    endsAt: optionalWibDate("Waktu selesai"),
    location: text("Lokasi", 200, 3),
    onlineUrl: url("Tautan acara"),
    quota: optionalNumber("Kuota", 100_000),
  })
  .refine((v) => !v.endsAt || v.endsAt > v.startsAt, {
    path: ["endsAt"],
    message: "Waktu selesai harus setelah waktu mulai",
  });

export const campaignSchema = z.object({
  title: text("Judul", 150, 5),
  description: text("Deskripsi", 5000, 10),
  target: rupiahField("Target dana", 100_000),
  bankName: text("Nama bank", 60, 2),
  accountNumber: text("Nomor rekening", 40, 5),
  accountHolder: text("Atas nama", 100, 3),
  deadline: optionalWibDate("Batas waktu"),
});

export const donationSchema = z.object({
  amount: rupiahField("Nominal", 10_000),
  message: optional("Pesan", 300),
  isAnonymous: checkbox,
});

export const majorSchema = z.object({
  code: text("Kode", 10, 2).transform((v) => v.toUpperCase()),
  name: text("Nama jurusan", 120, 3),
});

export const messageSchema = z.string().trim().max(4000, "Pesan maksimal 4000 karakter");
export const groupSchema = z.object({ name: text("Nama grup", 80, 3) });

export const adminAccountSchema = z.object({ ...identity, email });

export const appearanceSchema = z.object({
  theme: z.enum(Object.keys(THEMES) as [string, ...string[]], { error: "Pilih tema" }),
  loginLayout: z.enum(Object.keys(LOGIN_LAYOUTS) as [string, ...string[]], { error: "Pilih tata letak" }),
  loginTitle: text("Judul", 120, 3),
  loginText: optional("Kalimat pendukung", 300),
  loginNotice: optional("Pengumuman", 300),
  removeImage: checkbox,
  removeLogo: checkbox,
});

export const reasonSchema = text("Alasan", 300, 5);
