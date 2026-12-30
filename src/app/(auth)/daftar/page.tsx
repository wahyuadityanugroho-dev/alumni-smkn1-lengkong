import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { register } from "@/actions/auth";
import { ActionForm, Input, Select, Submit, Textarea } from "@/components/form";
import { getUser } from "@/lib/auth";
import { getMajorOptions, yearOptions } from "@/lib/options";

export const metadata: Metadata = { title: "Daftar" };

export default async function Page() {
  if (await getUser()) redirect("/");
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">Daftar sebagai alumni</h1>
      <p className="mt-2 text-sm text-abu">Admin akan mencocokkan data Anda sebelum akun aktif.</p>
      <ActionForm action={register} className="mt-6 space-y-5">
        <Input name="name" label="Nama lengkap" hint="Sesuai ijazah agar mudah dikenali" autoComplete="name" maxLength={100} />
        <div className="grid grid-cols-2 gap-3">
          <Select name="graduationYear" label="Tahun lulus" placeholder="Pilih" options={yearOptions()} />
          <Select name="majorId" label="Jurusan" placeholder="Pilih" options={await getMajorOptions()} />
        </div>
        <Input name="whatsapp" label="Nomor WhatsApp" optional type="tel" inputMode="tel" autoComplete="tel" placeholder="081234567890" hint="Memudahkan admin menghubungi Anda" />
        <Input name="email" label="Email" type="email" inputMode="email" autoComplete="email" />
        <Input name="password" label="Kata sandi" type="password" autoComplete="new-password" hint="Minimal 8 karakter" />
        <Textarea name="verificationNote" label="Keterangan untuk admin" optional rows={3} maxLength={500} placeholder="Misalnya NISN, kelas, atau nama wali kelas" />
        <Submit className="btn btn-primary w-full">Daftar</Submit>
      </ActionForm>
      <p className="mt-6 text-sm">Sudah punya akun? <Link href="/masuk" className="link">Masuk</Link></p>
    </>
  );
}
