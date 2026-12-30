"use server";
import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { fail, parseForm, type ActionState } from "@/lib/action";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { notify } from "@/lib/notify";
import { removeImage, saveImage, UploadError } from "@/lib/upload";
import { adminAccountSchema, appearanceSchema, majorSchema, reasonSchema } from "@/lib/validation";

const done = (message: string): ActionState => {
  revalidatePath("/", "layout");
  return { ok: true, message };
};

/** Admin tidak bisa mengubah akunnya sendiri, sehingga selalu tersisa minimal satu admin aktif. */
async function target(id: string) {
  const me = await requireAdmin();
  const user = await db.user.findUnique({ where: { id: String(id) } });
  return user && user.id !== me.id ? user : null;
}
const notAllowed = () => fail("Akun tidak ditemukan atau merupakan akun Anda sendiri.");

export async function approveUser(id: string) {
  const u = await target(id);
  if (!u) return notAllowed();
  await db.user.update({ where: { id: u.id }, data: { status: "APPROVED", rejectReason: null } });
  if (u.status !== "SUSPENDED") after(() => notify(db, [u.id], { type: "AKUN", text: "Akun Anda sudah aktif. Selamat datang di keluarga alumni!", href: "/profil/edit", dedupeKey: `aktif:${u.id}` }));
  return done(`${u.name} sekarang aktif`);
}

export async function rejectUser(id: string, reason: string) {
  const u = await target(id);
  if (!u) return notAllowed();
  const r = reasonSchema.safeParse(reason);
  if (!r.success) return fail(r.error.issues[0].message);
  const { count } = await db.user.updateMany({
    where: { id: u.id, status: "PENDING" },
    data: { status: "REJECTED", rejectReason: r.data },
  });
  return count ? done(`Pendaftaran ${u.name} ditolak`) : fail("Pendaftaran ini sudah diproses.");
}

export async function suspendUser(id: string) {
  const u = await target(id);
  if (!u) return notAllowed();
  await db.user.update({ where: { id: u.id }, data: { status: "SUSPENDED", sessionVersion: { increment: 1 } } });
  await db.pushSubscription.deleteMany({ where: { userId: u.id } });
  return done(`${u.name} diblokir`);
}

export async function setAdmin(id: string, admin: boolean) {
  const u = await target(id);
  if (!u) return notAllowed();
  if (admin && u.status !== "APPROVED") return fail("Hanya alumni aktif yang bisa dijadikan admin.");
  await db.user.update({ where: { id: u.id }, data: { role: admin ? "ADMIN" : "ALUMNI" } });
  return done(admin ? `${u.name} sekarang admin` : `${u.name} bukan admin lagi`);
}

const CHARS = "abcdefghjkmnpqrstuvwxyz23456789";
const temporaryPassword = () => Array.from({ length: 12 }, () => CHARS[randomInt(CHARS.length)]).join("");

/** Pengganti "lupa kata sandi" lewat email: admin menyampaikan kata sandi sementara secara langsung. */
export async function resetPassword(id: string): Promise<ActionState & { password?: string }> {
  const u = await target(id);
  if (!u) return notAllowed();
  const password = temporaryPassword();
  await db.user.update({
    where: { id: u.id },
    data: { passwordHash: await bcrypt.hash(password, 11), sessionVersion: { increment: 1 } },
  });
  await db.pushSubscription.deleteMany({ where: { userId: u.id } });
  return { ok: true, password };
}

export async function setPostHidden(id: string, hidden: boolean) {
  await requireAdmin();
  await db.post.update({ where: { id: String(id) }, data: { hidden: Boolean(hidden) } });
  return done(hidden ? "Postingan disembunyikan" : "Postingan ditampilkan kembali");
}

export async function setJobHidden(id: string, hidden: boolean) {
  await requireAdmin();
  await db.job.update({ where: { id: String(id) }, data: { hidden: Boolean(hidden) } });
  return done(hidden ? "Lowongan disembunyikan" : "Lowongan ditampilkan kembali");
}

export async function saveMajor(form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, state } = parseForm(majorSchema, form);
  if (!data) return state;
  const id = form.get("id")?.toString();
  try {
    if (id) await db.major.update({ where: { id }, data });
    else await db.major.create({ data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return fail("Kode atau nama jurusan sudah dipakai.");
    throw e;
  }
  return done("Jurusan disimpan");
}

export async function deleteMajor(id: string): Promise<ActionState> {
  await requireAdmin();
  if (await db.user.count({ where: { majorId: String(id) } }))
    return fail("Jurusan masih dipakai alumni, jadi tidak bisa dihapus.");
  await db.major.deleteMany({ where: { id: String(id) } });
  return done("Jurusan dihapus");
}

/** Membuat akun admin baru secara langsung, tanpa melalui pendaftaran. */
export async function createAdmin(form: FormData): Promise<ActionState & { password?: string }> {
  await requireAdmin();
  const { data, state } = parseForm(adminAccountSchema, form);
  if (!data) return state;
  if (!(await db.major.findUnique({ where: { id: data.majorId } })))
    return fail("Periksa kembali isian yang ditandai.", { majorId: "Pilih jurusan" });
  const password = temporaryPassword();
  try {
    await db.user.create({ data: { ...data, role: "ADMIN", status: "APPROVED", passwordHash: await bcrypt.hash(password, 11) } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return fail("Email ini sudah terdaftar.", { email: "Sudah terdaftar. Cari namanya di bagian Angkat alumni" });
    throw e;
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: `Akun admin ${data.name} dibuat`, password };
}

export async function saveAppearance(form: FormData): Promise<ActionState> {
  await requireAdmin();
  const { data, state } = parseForm(appearanceSchema, form);
  if (!data) return state;
  const { removeImage: dropImage, removeLogo: dropLogo, ...values } = data;
  const old = await db.siteSetting.findUnique({ where: { id: 1 } });
  const newImage = await tryImage(form.get("loginImage"), "loginImage");
  if (newImage.error) return newImage.error;
  const newLogo = await tryImage(form.get("logo"), "logo");
  if (newLogo.error) return newLogo.error;
  const loginImage = newImage.name ?? (dropImage ? null : (old?.loginImage ?? null));
  const logo = newLogo.name ?? (dropLogo ? null : (old?.logo ?? null));
  if (values.loginLayout === "foto" && !loginImage)
    return fail("Tata letak foto membutuhkan sebuah foto.", { loginImage: "Pilih foto sekolah terlebih dahulu" });
  await db.siteSetting.upsert({ where: { id: 1 }, update: { ...values, loginImage, logo }, create: { id: 1, ...values, loginImage, logo } });
  if (old && old.loginImage !== loginImage) await removeImage(old.loginImage);
  if (old && old.logo !== logo) await removeImage(old.logo);
  revalidatePath("/", "layout");
  return { ok: true, message: "Tampilan disimpan", redirectTo: "/admin/tampilan" };
}

async function tryImage(file: FormDataEntryValue | null, field: string): Promise<{ name?: string | null; error?: ActionState }> {
  try {
    return { name: await saveImage(file, "site") };
  } catch (e) {
    if (e instanceof UploadError) return { error: fail(e.message, { [field]: e.message }) };
    throw e;
  }
}
