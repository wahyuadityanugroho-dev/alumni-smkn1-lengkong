import { KeyRound, MessagesSquare, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Feed } from "@/components/feed";
import { LogoutButton } from "@/components/push";
import { ProfileView } from "@/components/profile-view";
import { Empty, Tag } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { DONATION_STATUS } from "@/lib/constants";
import { db } from "@/lib/db";
import { getFeed } from "@/lib/feed";
import { dateShort, rupiah } from "@/lib/format";
import { toViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Profil saya" };

export default async function Page() {
  const me = await requireMember();
  const [feed, donations, jobs] = await Promise.all([
    getFeed(me.id, { authorId: me.id }),
    db.donation.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, take: 20, include: { campaign: { select: { title: true } } } }),
    db.job.findMany({ where: { posterId: me.id }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const missing = [!me.photo && "foto", !me.jobTitle && "pekerjaan", !me.city && "kota domisili", !me.bio && "bio"].filter(Boolean);
  return (
    <div className="max-w-2xl space-y-4">
      <ProfileView user={me} own actions={
        <>
          <Link href="/profil/edit" className="btn btn-primary"><Pencil className="size-4" aria-hidden />Edit profil</Link>
          <Link href="/profil/sandi" className="btn btn-quiet"><KeyRound className="size-4" aria-hidden />Ganti kata sandi</Link>
          <LogoutButton />
        </>
      } />
      {missing.length > 0 && <p className="panel bg-marka-soft! p-4 text-sm">Lengkapi {missing.join(", ")} agar teman lama lebih mudah menemukan Anda.</p>}
      {donations.length > 0 && (
        <section className="space-y-3">
          <h2 className="px-4 font-bold sm:px-0">Donasi saya</h2>
          <ul className="panel divide-y divide-garis">
            {donations.map((d) => (
              <li key={d.id} className="p-4">
                <Link href={`/kegiatan/donasi/${d.campaignId}`} className="font-semibold hover:underline">{d.campaign.title}</Link>
                <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-abu"><span className="font-bold text-tinta">{rupiah(d.amount)}</span>{dateShort(d.createdAt)}
                  <Tag tone={d.status === "VERIFIED" ? "hijau" : d.status === "REJECTED" ? "merah" : "kuning"}>{DONATION_STATUS[d.status]}</Tag></p>
                {d.rejectReason && <p className="mt-1.5 text-sm text-merah">Alasan: {d.rejectReason}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {jobs.length > 0 && (
        <section className="space-y-3">
          <h2 className="px-4 font-bold sm:px-0">Lowongan saya</h2>
          <ul className="panel divide-y divide-garis">
            {jobs.map((j) => (
              <li key={j.id}><Link href={`/lowongan/${j.id}`} className="flex items-center justify-between gap-3 p-4 row-link"><span><span className="block font-semibold">{j.title}</span><span className="text-sm text-abu">{j.company}</span></span><Tag tone={j.hidden ? "merah" : j.isOpen ? "hijau" : "netral"}>{j.hidden ? "Disembunyikan admin" : j.isOpen ? "Dibuka" : "Ditutup"}</Tag></Link></li>
            ))}
          </ul>
        </section>
      )}
      <h2 className="px-4 font-bold sm:px-0">Postingan saya</h2>
      <Feed initial={feed} authorId={me.id} me={toViewer(me)} empty={<Empty icon={MessagesSquare} title="Anda belum pernah memposting"><Link href="/" className="link">Tulis kabar pertama Anda</Link></Empty>} />
    </div>
  );
}
