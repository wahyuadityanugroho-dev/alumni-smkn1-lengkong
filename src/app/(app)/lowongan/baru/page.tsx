import type { Metadata } from "next";
import Link from "next/link";
import { createJob } from "@/actions/jobs";
import { ActionForm, Input, RupiahInput, Select, Submit, Textarea } from "@/components/form";
import { PageTitle } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { JOB_TYPES } from "@/lib/constants";

export const metadata: Metadata = { title: "Pasang lowongan" };

export default async function Page() {
  const me = await requireMember();
  return (
    <div className="max-w-2xl space-y-4">
      <PageTitle title="Pasang lowongan">Lowongan langsung terlihat oleh semua alumni.</PageTitle>
      <ActionForm action={createJob} className="panel space-y-5 p-5">
        <Input name="title" label="Nama posisi atau proyek" maxLength={120} placeholder="Teknisi jaringan" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input name="company" label="Perusahaan" maxLength={120} />
          <Select name="type" label="Tipe kerja" placeholder="Pilih tipe" options={Object.entries(JOB_TYPES).map(([value, label]) => ({ value, label }))} />
        </div>
        <Input name="location" label="Lokasi" maxLength={120} placeholder="Nganjuk, atau Remote" />
        <div className="grid gap-5 sm:grid-cols-2">
          <RupiahInput name="salaryMin" label="Gaji minimum" optional />
          <RupiahInput name="salaryMax" label="Gaji maksimum" optional />
        </div>
        <Textarea name="description" label="Deskripsi" rows={8} maxLength={5000} hint="Tuliskan tugas, syarat, dan batas waktu lamaran" />
        <Input name="applyWhatsapp" label="Lamar lewat WhatsApp" type="tel" defaultValue={me.whatsapp ?? ""} placeholder="081234567890" hint="Isi WhatsApp atau tautan, boleh keduanya" />
        <Input name="applyUrl" label="Tautan lamaran" optional inputMode="url" placeholder="https://" />
        <div className="flex gap-2"><Submit>Terbitkan lowongan</Submit><Link href="/lowongan" className="btn btn-quiet">Batal</Link></div>
      </ActionForm>
    </div>
  );
}
