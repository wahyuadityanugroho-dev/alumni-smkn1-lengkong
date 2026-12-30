/** Membuat admin pertama dan daftar jurusan awal di server produksi. Aman dijalankan ulang. */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_MAJORS } from "../prisma/majors";

const db = new PrismaClient();
async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 8) throw new Error("Isi ADMIN_EMAIL dan ADMIN_PASSWORD (minimal 8 karakter) di .env");
  if ((await db.major.count()) === 0) await db.major.createMany({ data: DEFAULT_MAJORS });
  if (await db.user.findUnique({ where: { email } })) {
    await db.user.update({ where: { email }, data: { role: "ADMIN", status: "APPROVED" } });
    return console.log(`${email} sudah ada dan sekarang berstatus admin. Kata sandinya tidak diubah.`);
  }
  const major = await db.major.findFirstOrThrow();
  await db.user.create({
    data: {
      name: process.env.ADMIN_NAME || "Admin Alumni", email, passwordHash: await bcrypt.hash(password, 11),
      role: "ADMIN", status: "APPROVED", graduationYear: new Date().getFullYear(), majorId: major.id,
    },
  });
  console.log(`Admin ${email} dibuat. Hapus ADMIN_PASSWORD dari .env, lalu perbarui angkatan dan jurusan di Edit profil.`);
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
