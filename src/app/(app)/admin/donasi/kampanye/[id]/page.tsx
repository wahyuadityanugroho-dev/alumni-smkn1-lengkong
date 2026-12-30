import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteCampaign, saveCampaign, setCampaignOpen } from "@/actions/campaigns";
import { ActionButton } from "@/components/action-button";
import { BackLink } from "@/components/back-link";
import { ActionForm, Checkbox, Input, PhotoInput, RupiahInput, Submit, Textarea } from "@/components/form";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { toWibInput } from "@/lib/format";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const c = id === "baru" ? null : await db.campaign.findUnique({ where: { id } });
  if (!c && id !== "baru") notFound();
  return (
    <div className="max-w-2xl space-y-4">
      <BackLink href="/admin/donasi">Kelola donasi</BackLink>
      <PageTitle title={c ? "Edit kampanye" : "Buat kampanye"} />
      <ActionForm action={saveCampaign} className="panel space-y-5 p-5">
        {c && <input type="hidden" name="id" value={c.id} />}
        <Input name="title" label="Judul" defaultValue={c?.title} maxLength={150} />
        <Textarea name="description" label="Deskripsi" rows={7} defaultValue={c?.description} maxLength={5000} hint="Jelaskan siapa yang dibantu dan bagaimana dana dipakai" />
        <div className="grid gap-5 sm:grid-cols-2">
          <RupiahInput name="target" label="Target dana" defaultValue={c?.target} />
          <Input name="deadline" label="Batas waktu" optional type="date" defaultValue={c?.deadline ? toWibInput(c.deadline).slice(0, 10) : ""} />
          <Input name="bankName" label="Nama bank" defaultValue={c?.bankName} maxLength={60} />
          <Input name="accountNumber" label="Nomor rekening" defaultValue={c?.accountNumber} maxLength={40} inputMode="numeric" />
        </div>
        <Input name="accountHolder" label="Atas nama" defaultValue={c?.accountHolder} maxLength={100} hint="Periksa ulang, donatur akan mentransfer ke rekening ini" />
        <PhotoInput label={c?.cover ? "Ganti foto sampul" : "Pilih foto sampul"} hint="Opsional" />
        {!c && <Checkbox name="announce" label="Kirim notifikasi ke semua alumni" defaultChecked />}
        <div className="flex flex-wrap gap-2"><Submit>Simpan kampanye</Submit><Link href="/admin/donasi" className="btn btn-quiet">Batal</Link></div>
      </ActionForm>
      {c && (
        <div className="flex flex-wrap gap-2 px-4 sm:px-0">
          <ActionButton action={setCampaignOpen.bind(null, c.id, !c.isOpen)}>{c.isOpen ? "Tutup kampanye" : "Buka kembali"}</ActionButton>
          <ActionButton className="btn btn-danger" action={deleteCampaign.bind(null, c.id)} confirm={{ title: "Hapus kampanye ini?", body: "Hanya kampanye tanpa donasi yang bisa dihapus.", button: "Hapus" }}>Hapus</ActionButton>
        </div>
      )}
    </div>
  );
}
