import type { Metadata } from "next";
import Link from "next/link";
import { updateProfile } from "@/actions/profile";
import { ActionForm, Checkbox, Input, PhotoInput, Select, Submit, Textarea } from "@/components/form";
import { Avatar, PageTitle } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { INDUSTRIES } from "@/lib/constants";
import { getMajorOptions, yearOptions } from "@/lib/options";

export const metadata: Metadata = { title: "Edit profil" };

export default async function Page() {
  const me = await requireMember();
  return (
    <div className="max-w-2xl space-y-4">
      <PageTitle title="Edit profil" />
      <ActionForm action={updateProfile} className="panel space-y-5 p-5">
        <div className="flex items-center gap-4">
          <Avatar name={me.name} photo={me.photo} year={me.graduationYear} size={72} />
          <PhotoInput compact label={me.photo ? "Ganti foto" : "Pilih foto"} />
        </div>
        <Input name="name" label="Nama lengkap" defaultValue={me.name} maxLength={100} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Select name="graduationYear" label="Tahun lulus" options={yearOptions()} defaultValue={me.graduationYear} />
          <Select name="majorId" label="Jurusan" options={await getMajorOptions()} defaultValue={me.majorId} />
          <Input name="jobTitle" label="Pekerjaan" optional defaultValue={me.jobTitle ?? ""} maxLength={100} placeholder="Teknisi, guru, wirausaha" />
          <Input name="company" label="Perusahaan atau usaha" optional defaultValue={me.company ?? ""} maxLength={100} />
          <Select name="industry" label="Bidang pekerjaan" optional placeholder="Pilih bidang" options={INDUSTRIES.map((v) => ({ value: v, label: v }))} defaultValue={me.industry ?? ""} />
          <Input name="city" label="Kota domisili" optional defaultValue={me.city ?? ""} maxLength={80} placeholder="Nganjuk" />
        </div>
        <Textarea name="bio" label="Bio singkat" optional defaultValue={me.bio ?? ""} maxLength={500} />
        <Input name="whatsapp" label="Nomor WhatsApp" optional type="tel" defaultValue={me.whatsapp ?? ""} placeholder="081234567890" />
        <Checkbox name="showWhatsapp" label="Izinkan alumni lain menghubungi saya lewat WhatsApp" defaultChecked={me.showWhatsapp} />
        <Input name="linkedin" label="Tautan LinkedIn" optional defaultValue={me.linkedin ?? ""} placeholder="linkedin.com/in/nama-anda" />
        <div className="flex gap-2"><Submit>Simpan profil</Submit><Link href="/profil" className="btn btn-quiet">Batal</Link></div>
      </ActionForm>
    </div>
  );
}
