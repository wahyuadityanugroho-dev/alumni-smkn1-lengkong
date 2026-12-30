import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { Progress, Prose, Tag } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getCampaigns } from "@/lib/campaigns";
import { DONATION_STATUS } from "@/lib/constants";
import { db } from "@/lib/db";
import { dateLong, dateShort, fileUrl, rupiah } from "@/lib/format";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember();
  const { id } = await params;
  const [[c], donors, mine] = await Promise.all([
    getCampaigns({ id }),
    db.donation.findMany({ where: { campaignId: id, status: "VERIFIED" }, orderBy: { verifiedAt: "desc" }, take: 30, select: { id: true, amount: true, message: true, isAnonymous: true, createdAt: true, user: { select: { name: true } } } }),
    db.donation.findMany({ where: { campaignId: id, userId: me.id, status: { not: "VERIFIED" } }, orderBy: { createdAt: "desc" } }),
  ]);
  if (!c) notFound();
  return (
    <div className="max-w-2xl space-y-4">
      <BackLink href="/kegiatan?tab=donasi">Galang dana</BackLink>
      <article className="panel overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c.cover && <img src={fileUrl(c.cover)} alt="" className="aspect-[2/1] w-full object-cover" />}
        <div className="space-y-5 p-5">
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight">{c.title}</h1>
          <div>
            <p><span className="text-2xl font-extrabold tabular-nums">{rupiah(c.collected)}</span> <span className="text-sm text-abu">dari {rupiah(c.target)}</span></p>
            <div className="my-3"><Progress value={c.collected} max={c.target} label="Dana terkumpul" /></div>
            <p className="text-sm text-abu">{Math.floor((c.collected / c.target) * 100)}% tercapai dari {c.donorCount} donasi{c.deadline && `, sampai ${dateLong(c.deadline)}`}</p>
          </div>
          {c.accepting ? <Link href={`/kegiatan/donasi/${id}/kirim`} className="btn btn-primary w-full">Donasi sekarang</Link> : <p className="rounded-lg bg-lantai p-4 text-sm font-semibold">Penggalangan dana ini sudah ditutup. Terima kasih kepada semua donatur.</p>}
          <Prose text={c.description} />
        </div>
      </article>
      {mine.length > 0 && (
        <section className="space-y-3">
          <h2 className="px-4 font-bold sm:px-0">Kiriman Anda</h2>
          <ul className="panel divide-y divide-garis">{mine.map((d) => (
            <li key={d.id} className="p-4 text-sm"><span className="flex items-center justify-between gap-3"><span className="font-bold">{rupiah(d.amount)}</span><Tag tone={d.status === "REJECTED" ? "merah" : "kuning"}>{DONATION_STATUS[d.status]}</Tag></span>{d.rejectReason && <span className="mt-1.5 block text-merah">Alasan: {d.rejectReason}</span>}</li>
          ))}</ul>
        </section>
      )}
      <section className="space-y-3">
        <h2 className="px-4 font-bold sm:px-0">Donatur</h2>
        {donors.length ? (
          <ul className="panel divide-y divide-garis">{donors.map((d) => (
            <li key={d.id} className="p-4"><span className="flex justify-between gap-3"><span className="font-semibold">{d.isAnonymous ? "Donatur anonim" : d.user.name}</span><span className="font-bold tabular-nums">{rupiah(d.amount)}</span></span>{d.message && <span className="mt-1 block text-sm">{d.message}</span>}<span className="text-xs text-abu">{dateShort(d.createdAt)}</span></li>
          ))}</ul>
        ) : <p className="panel p-4 text-sm text-abu">Belum ada donasi terverifikasi. Anda bisa menjadi yang pertama.</p>}
      </section>
    </div>
  );
}
