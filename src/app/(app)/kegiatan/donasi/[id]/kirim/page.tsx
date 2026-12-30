import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { submitDonation } from "@/actions/campaigns";
import { BackLink } from "@/components/back-link";
import { CopyButton } from "@/components/copy-button";
import { ActionForm, Checkbox, Input, PhotoInput, RupiahInput, Submit } from "@/components/form";
import { PageTitle } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getCampaigns } from "@/lib/campaigns";

export const metadata: Metadata = { title: "Kirim donasi" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireMember();
  const { id } = await params;
  const [c] = await getCampaigns({ id });
  if (!c) notFound();
  if (!c.accepting) redirect(`/kegiatan/donasi/${id}`);
  return (
    <div className="max-w-xl space-y-4">
      <BackLink href={`/kegiatan/donasi/${id}`}>Kembali ke kampanye</BackLink>
      <PageTitle title="Kirim donasi">{c.title}</PageTitle>
      <section className="panel p-5">
        <h2 className="font-bold">1. Transfer ke rekening ini</h2>
        <p className="mt-3 text-sm text-abu">{c.bankName}, atas nama {c.accountHolder}</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <p className="text-2xl font-extrabold tabular-nums">{c.accountNumber}</p>
          <CopyButton value={c.accountNumber.replace(/[^\d]/g, "")} label="Salin nomor" />
        </div>
      </section>
      <ActionForm action={submitDonation} className="panel space-y-5 p-5">
        <h2 className="font-bold">2. Unggah bukti transfer</h2>
        <input type="hidden" name="campaignId" value={id} />
        <RupiahInput name="amount" label="Nominal yang ditransfer" hint="Minimal Rp10.000" />
        <PhotoInput label="Pilih foto bukti transfer" hint="Hanya Anda dan admin yang bisa melihatnya" />
        <Input name="message" label="Pesan atau doa" optional maxLength={300} />
        <Checkbox name="isAnonymous" label="Sembunyikan nama saya dari daftar donatur" />
        <Submit className="btn btn-primary w-full">Kirim bukti donasi</Submit>
        <p className="text-sm text-abu">Donasi masuk ke total setelah admin mencocokkan bukti dengan mutasi rekening.</p>
      </ActionForm>
    </div>
  );
}
