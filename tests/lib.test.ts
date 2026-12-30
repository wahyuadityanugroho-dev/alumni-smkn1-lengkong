import { describe, expect, it } from "vitest";
import { normalizeWhatsapp, parseWib, salaryRange, toWibInput } from "../src/lib/format";
import { rateLimited } from "../src/lib/rate-limit";
import { signSession, verifySession } from "../src/lib/session-token";
import { donationSchema, eventSchema, jobSchema, profileSchema, registerSchema } from "../src/lib/validation";
import { FILE_PATTERN } from "../src/lib/files";

process.env.AUTH_SECRET = "x".repeat(40);

describe("format", () => {
  it("menyeragamkan nomor WhatsApp", () => {
    for (const v of ["081234567890", "+62 812-3456-7890", "6281234567890", "81234567890"]) expect(normalizeWhatsapp(v)).toBe("6281234567890");
    expect(normalizeWhatsapp("0358552340")).toBeNull();
    expect(normalizeWhatsapp("abc")).toBeNull();
  });
  it("membaca input waktu sebagai WIB", () => {
    expect(parseWib("2027-01-10T08:00").toISOString()).toBe("2027-01-10T01:00:00.000Z");
    expect(toWibInput(parseWib("2027-01-10T08:00"))).toBe("2027-01-10T08:00");
    expect(toWibInput(parseWib("2027-01-10"))).toBe("2027-01-10T23:59");
  });
  it("menulis kisaran gaji", () => {
    expect(salaryRange(4_500_000, 5_500_000)).toBe("Rp4,5 jt sampai Rp5,5 jt");
    expect(salaryRange(null, null)).toBeNull();
  });
});

describe("sesi", () => {
  it("menerima token asli dan menolak yang diubah", async () => {
    const t = await signSession({ sub: "u1", ver: 2 });
    expect(await verifySession(t)).toEqual({ sub: "u1", ver: 2 });
    expect(await verifySession(t.slice(0, -3) + "abc")).toBeNull();
    const [h, , s] = t.split(".");
    expect(await verifySession([h, Buffer.from('{"sub":"admin","ver":0}').toString("base64url"), s].join("."))).toBeNull();
  });
});

describe("validasi", () => {
  const reg = { name: "Budi Hartono", email: "Budi@Contoh.test", password: "rahasia123", graduationYear: "2018", majorId: "m1" };
  it("pendaftaran tidak bisa menyelipkan role atau status", () => {
    const r = registerSchema.parse({ ...reg, role: "ADMIN", status: "APPROVED" });
    expect(r).not.toHaveProperty("role");
    expect(r).not.toHaveProperty("status");
    expect(r.email).toBe("budi@contoh.test");
  });
  it("tahun lulus kosong ditolak", () => expect(registerSchema.safeParse({ ...reg, graduationYear: "" }).success).toBe(false));
  it("menolak tautan javascript:", () => {
    const p = { ...reg, linkedin: "javascript:alert(1)" };
    expect(profileSchema.safeParse(p).success).toBe(false);
    expect(profileSchema.parse({ ...p, linkedin: "linkedin.com/in/budi" }).linkedin).toBe("https://linkedin.com/in/budi");
  });
  it("lowongan butuh cara melamar dan kisaran gaji yang benar", () => {
    const j = { title: "Teknisi", company: "CV Contoh", location: "Nganjuk", type: "FULL_TIME", description: "Deskripsi pekerjaan yang cukup panjang" };
    expect(jobSchema.safeParse(j).success).toBe(false);
    expect(jobSchema.safeParse({ ...j, applyWhatsapp: "081234567890", salaryMin: "5.000.000", salaryMax: "4.000.000" }).success).toBe(false);
    expect(jobSchema.parse({ ...j, applyWhatsapp: "081234567890", salaryMin: "5.000.000", salaryMax: "" }).salaryMin).toBe(5_000_000);
  });
  it("nominal donasi", () => {
    expect(donationSchema.parse({ amount: "150.000" }).amount).toBe(150_000);
    for (const amount of ["", "5.000", "9.999.999.999"]) expect(donationSchema.safeParse({ amount }).success).toBe(false);
  });
  it("acara tidak bisa selesai sebelum mulai", () => {
    const e = { title: "Reuni kecil", description: "Kumpul bersama", location: "Aula", startsAt: "2027-01-10T08:00" };
    expect(eventSchema.parse({ ...e, endsAt: "", quota: "" })).toMatchObject({ endsAt: null, quota: null });
    expect(eventSchema.safeParse({ ...e, endsAt: "2027-01-10T07:00" }).success).toBe(false);
  });
});

it("pembatas percobaan membuka kembali setelah jendela waktu", () => {
  expect([1, 2, 3].map((n) => rateLimited("k", 2, 1000, n))).toEqual([false, false, true]);
  expect(rateLimited("k", 2, 1000, 2000)).toBe(false);
});

it("pola berkas menolak path traversal", () => {
  expect(FILE_PATTERN.test("proof/../../.env")).toBe(false);
  expect(FILE_PATTERN.test("avatar/123e4567-e89b-12d3-a456-426614174000.webp")).toBe(true);
});
