import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/actions/auth";
import { ActionForm, Input, Submit } from "@/components/form";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Masuk" };

export default async function Page() {
  if (await getUser()) redirect("/");
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">Masuk</h1>
      <ActionForm action={login} className="mt-6 space-y-5">
        <Input name="email" label="Email" type="email" autoComplete="email" inputMode="email" />
        <Input name="password" label="Kata sandi" type="password" autoComplete="current-password" />
        <Submit className="btn btn-primary w-full">Masuk</Submit>
      </ActionForm>
      <p className="mt-6 text-sm">Belum punya akun? <Link href="/daftar" className="link">Daftar sebagai alumni</Link></p>
      <p className="mt-2 text-sm text-abu">Lupa kata sandi? Minta admin alumni membuatkan kata sandi sementara.</p>
    </>
  );
}
