"use server";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { fail, parseForm, type ActionState } from "@/lib/action";
import { createSession, destroySession, requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminIds, notify } from "@/lib/notify";
import { clearLimit, rateLimited } from "@/lib/rate-limit";
import { loginSchema, passwordSchema, registerSchema } from "@/lib/validation";

const QUARTER = 15 * 60_000;
// Dibandingkan saat email tidak ada, agar lama respons tidak membocorkan email yang terdaftar.
const DUMMY_HASH = bcrypt.hashSync("tidak-pernah-cocok", 11);

async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",").pop()?.trim() ?? "lokal";
}

export async function login(form: FormData): Promise<ActionState> {
  const { data, state } = parseForm(loginSchema, form);
  if (!data) return state;
  const key = `login:${data.email}`;
  if (rateLimited(key, 8, QUARTER) || rateLimited(`login-ip:${await clientIp()}`, 60, QUARTER))
    return fail("Terlalu banyak percobaan masuk. Coba lagi 15 menit lagi.");

  const user = await db.user.findUnique({ where: { email: data.email } });
  const match = await bcrypt.compare(data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !match) return fail("Email atau kata sandi tidak cocok.");
  if (user.status === "SUSPENDED") return fail("Akun ini diblokir. Hubungi admin alumni untuk informasi lebih lanjut.");

  clearLimit(key);
  await createSession(user);
  return { ok: true, redirectTo: user.status === "APPROVED" ? "/" : "/menunggu" };
}

export async function register(form: FormData): Promise<ActionState> {
  const { data, state } = parseForm(registerSchema, form);
  if (!data) return state;
  if (rateLimited(`daftar:${await clientIp()}`, 20, 60 * 60_000))
    return fail("Terlalu banyak pendaftaran dari jaringan ini. Coba lagi satu jam lagi.");
  if (!(await db.major.findUnique({ where: { id: data.majorId } })))
    return fail("Periksa kembali isian yang ditandai.", { majorId: "Pilih jurusan" });

  const { password, ...profile } = data;
  try {
    const user = await db.user.create({ data: { ...profile, passwordHash: await bcrypt.hash(password, 11) } });
    await createSession(user);
    after(async () => notify(db, await adminIds(db), { type: "ADMIN", actorId: user.id, text: `${user.name}, lulusan ${user.graduationYear}, menunggu verifikasi`, href: "/admin/alumni?status=PENDING", push: "Pendaftar baru" }));
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return fail("Email ini sudah terdaftar.", { email: "Email sudah terdaftar. Silakan masuk" });
    throw e;
  }
  return { ok: true, message: "Pendaftaran terkirim", redirectTo: "/menunggu" };
}

export async function logout() {
  await destroySession();
  redirect("/masuk");
}

export async function changePassword(form: FormData): Promise<ActionState> {
  const me = await requireMember();
  const { data, state } = parseForm(passwordSchema, form);
  if (!data) return state;
  if (rateLimited(`sandi:${me.id}`, 8, QUARTER)) return fail("Terlalu banyak percobaan. Coba lagi 15 menit lagi.");
  const { passwordHash } = await db.user.findUniqueOrThrow({ where: { id: me.id }, select: { passwordHash: true } });
  if (!(await bcrypt.compare(data.current, passwordHash)))
    return fail("Kata sandi saat ini salah.", { current: "Kata sandi saat ini salah" });
  const user = await db.user.update({
    where: { id: me.id },
    data: { passwordHash: await bcrypt.hash(data.password, 11), sessionVersion: { increment: 1 } },
  });
  await db.pushSubscription.deleteMany({ where: { userId: me.id } });
  await createSession(user);
  return { ok: true, message: "Kata sandi diganti", redirectTo: "/profil" };
}
