import { HandCoins, Plus } from "lucide-react";
import Link from "next/link";
import { rejectDonation, verifyDonation } from "@/actions/campaigns";
import { ActionButton } from "@/components/action-button";
import { Empty, PageTitle, PersonRow, Progress, Tag } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getCampaigns } from "@/lib/campaigns";
import { DONATION_STATUS } from "@/lib/constants";
import { db } from "@/lib/db";
import { personSelect } from "@/lib/feed";
import { dateShort, fileUrl, rupiah, timeWib } from "@/lib/format";

export default async function Page() {
  await requireAdmin();
  const include = { user: { select: personSelect }, campaign: { select: { title: true, bankName: true } }, verifiedBy: { select: { name: true } } };
  const [pending, history, campaigns] = await Promise.all([
    db.donation.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, take: 50, include }),
    db.donation.findMany({ where: { status: { not: "PENDING" } }, orderBy: { verifiedAt: "desc" }, take: 20, include }),
    getCampaigns(),
  ]);
  return (
    <>
      <PageTitle title="Kelola donasi" action={<Link href="/admin/donasi/kampanye/baru" className="btn btn-primary"><Plus className="size-5" aria-hidden />Buat kampanye</Link>} />
      <section className="space-y-3">
        <h2 className="px-4 font-bold sm:px-0">Perlu diperiksa ({pending.length})</h2>
        {pending.length ? (
          <ul className="panel divide-y divide-garis">{pending.map((d) => (
            <li key={d.id} className="grid gap-4 p-4 sm:grid-cols-[140px_1fr] sm:p-5">
              <a href={fileUrl(d.proof)} target="_blank" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={fileUrl(d.proof)} alt={`Bukti transfer ${d.user.name}, buka ukuran penuh`} loading="lazy" className="h-44 w-full rounded-lg border border-garis bg-lantai object-contain" />
              </a>
              <div className="space-y-3">
                <PersonRow person={d.user} note={`${dateShort(d.createdAt)}, ${timeWib(d.createdAt)}`} />
                <p><span className="block text-2xl font-extrabold tabular-nums">{rupiah(d.amount)}</span><span className="text-sm text-abu">untuk {d.campaign.title} ({d.campaign.bankName})</span></p>
                {d.message && <p className="text-sm">Pesan: {d.message}</p>}
                {d.isAnonymous && <Tag>Donatur anonim</Tag>}
                <div className="flex flex-wrap gap-2">
                  <ActionButton className="btn btn-primary" action={verifyDonation.bind(null, d.id)}>Verifikasi</ActionButton>
                  <ActionButton className="btn btn-danger" action={rejectDonation.bind(null, d.id)} reasonLabel="Alasan penolakan" confirm={{ title: "Tolak bukti donasi ini?", body: "Alasan akan terlihat oleh donatur.", button: "Tolak" }}>Tolak</ActionButton>
                </div>
              </div>
            </li>
          ))}</ul>
        ) : <Empty icon={HandCoins} title="Semua bukti donasi sudah diperiksa" />}
      </section>
      <section className="space-y-3">
        <h2 className="px-4 pt-2 font-bold sm:px-0">Kampanye</h2>
        <ul className="panel divide-y divide-garis overflow-hidden">{campaigns.map((c) => (
          <li key={c.id}><Link href={`/admin/donasi/kampanye/${c.id}`} className="block p-4 row-link">
            <span className="mb-2.5 flex justify-between gap-3"><span className="font-bold">{c.title}</span><Tag tone={c.accepting ? "hijau" : "netral"}>{c.accepting ? "Dibuka" : "Ditutup"}</Tag></span>
            <Progress value={c.collected} max={c.target} label={`Dana terkumpul ${c.title}`} />
            <span className="mt-2 block text-sm">{rupiah(c.collected)} dari {rupiah(c.target)}</span>
          </Link></li>
        ))}{!campaigns.length && <li className="p-4 text-sm text-abu">Belum ada kampanye.</li>}</ul>
      </section>
      {history.length > 0 && (
        <section className="space-y-3">
          <h2 className="px-4 pt-2 font-bold sm:px-0">Riwayat pemeriksaan</h2>
          <ul className="panel divide-y divide-garis">{history.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 p-4 text-sm">
              <span className="min-w-0 flex-1 basis-52"><span className="font-semibold">{d.user.name}</span><span className="block text-abu">{d.campaign.title}</span></span>
              <span className="font-bold tabular-nums">{rupiah(d.amount)}</span><Tag tone={d.status === "VERIFIED" ? "hijau" : "merah"}>{DONATION_STATUS[d.status]}</Tag>
              <a href={fileUrl(d.proof)} target="_blank" className="link">Lihat bukti</a>
              <span className="w-full text-xs text-abu">Diperiksa {d.verifiedBy?.name}{d.verifiedAt && `, ${dateShort(d.verifiedAt)}`}{d.rejectReason && `. Alasan: ${d.rejectReason}`}</span>
            </li>
          ))}</ul>
        </section>
      )}
    </>
  );
}
