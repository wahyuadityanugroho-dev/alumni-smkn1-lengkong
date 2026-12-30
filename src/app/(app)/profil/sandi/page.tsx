import type { Metadata } from "next";
import Link from "next/link";
import { changePassword } from "@/actions/auth";
import { ActionForm, Input, Submit } from "@/components/form";
import { PageTitle } from "@/components/ui";
import { requireMember } from "@/lib/auth";

export const metadata: Metadata = { title: "Ganti kata sandi" };

export default async function Page() {
  await requireMember();
  return (
    <div className="max-w-md space-y-4">
      <PageTitle title="Ganti kata sandi">Perangkat lain yang masih masuk akan otomatis keluar.</PageTitle>
      <ActionForm action={changePassword} className="panel space-y-5 p-5">
        <Input name="current" label="Kata sandi saat ini" type="password" autoComplete="current-password" />
        <Input name="password" label="Kata sandi baru" type="password" autoComplete="new-password" hint="Minimal 8 karakter" />
        <Input name="confirm" label="Ulangi kata sandi baru" type="password" autoComplete="new-password" />
        <div className="flex gap-2"><Submit>Ganti kata sandi</Submit><Link href="/profil" className="btn btn-quiet">Batal</Link></div>
      </ActionForm>
    </div>
  );
}
