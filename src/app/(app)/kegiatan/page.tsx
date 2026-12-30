import { CalendarDays, HandHeart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DateBlock, Empty, PageTitle, Progress, Tag } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getCampaigns } from "@/lib/campaigns";
import { db } from "@/lib/db";
import { dateLong, daysLeft, dayNumber, fileUrl, monthShort, rupiah, timeWib } from "@/lib/format";

export const metadata: Metadata = { title: "Event dan donasi" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const me = await requireMember();
  const donasi = (await searchParams).tab === "donasi";
  return (
    <div className="max-w-3xl space-y-4">
      <PageTitle title={donasi ? "Galang dana" : "Event alumni"}>{donasi ? "Bantu sesama alumni, sekolah, dan warga sekitar" : "Reuni, pelatihan, dan kumpul alumni"}</PageTitle>
      <nav aria-label="Event atau donasi" className="flex gap-2 px-4 sm:px-0">
        <Link href="/kegiatan" className="tab" aria-current={!donasi ? "page" : undefined}>Event</Link>
        <Link href="/kegiatan?tab=donasi" className="tab" aria-current={donasi ? "page" : undefined}>Donasi</Link>
      </nav>
      {donasi ? <Campaigns /> : <Events userId={me.id} />}
    </div>
  );
}

async function Events({ userId }: { userId: string }) {
  const now = new Date();
  const include = { _count: { select: { rsvps: true } }, rsvps: { where: { userId }, select: { userId: true } } };
  const running = { OR: [{ startsAt: { gte: now } }, { endsAt: { gte: now } }] };
  const [upcoming, past] = await Promise.all([
    db.event.findMany({ where: running, orderBy: { startsAt: "asc" }, include }),
    db.event.findMany({ where: { NOT: { OR: [{ startsAt: { gte: now } }, { AND: [{ endsAt: { not: null } }, { endsAt: { gte: now } }] }] } }, orderBy: { startsAt: "desc" }, take: 10, include }),
  ]);
  const list = (items: typeof upcoming, done: boolean) => (
    <ul className="panel divide-y divide-garis overflow-hidden">
      {items.map((e) => (
        <li key={e.id}>
          <Link href={`/kegiatan/event/${e.id}`} className="row-link flex gap-4 p-4 sm:p-5">
            <DateBlock day={dayNumber(e.startsAt)} month={monthShort(e.startsAt)} />
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold leading-snug">{e.title}</span>
              <span className="mt-1 block text-sm text-abu">{dateLong(e.startsAt)}, {timeWib(e.startsAt)}</span>
              <span className="block text-sm text-abu">{e.location}</span>
              <span className="mt-2.5 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold">{e._count.rsvps}{e.quota ? ` dari ${e.quota}` : ""} {done ? "hadir" : "terdaftar"}</span>
                {!done && daysLeft(e.startsAt) && <Tag tone="kuning">{daysLeft(e.startsAt)}</Tag>}
                {!done && e.rsvps.length > 0 && <Tag tone="hijau">Anda hadir</Tag>}
                {!done && !e.rsvps.length && e.quota !== null && e._count.rsvps >= e.quota && <Tag tone="merah">Penuh</Tag>}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      {upcoming.length ? list(upcoming, false) : <Empty icon={CalendarDays} title="Belum ada acara mendatang">Acara baru dari admin akan muncul di sini.</Empty>}
      {past.length > 0 && <><h2 className="px-4 pt-4 font-bold sm:px-0">Acara yang sudah selesai</h2>{list(past, true)}</>}
    </>
  );
}

async function Campaigns() {
  const items = await getCampaigns();
  if (!items.length) return <Empty icon={HandHeart} title="Belum ada galang dana">Kampanye baru dari admin akan muncul di sini.</Empty>;
  return (
    <ul className="space-y-3">
      {items.map((c) => (
        <li key={c.id}>
          <Link href={`/kegiatan/donasi/${c.id}`} className="panel group block overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c.cover && <img src={fileUrl(c.cover)} alt="" loading="lazy" className="aspect-[5/2] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
            <span className="block p-4 sm:p-5">
              <span className="flex items-start justify-between gap-3"><span className="text-lg font-bold leading-snug">{c.title}</span>{!c.accepting && <Tag>Selesai</Tag>}</span>
              <span className="mt-2 line-clamp-2 block text-sm text-abu">{c.description}</span>
              <span className="mt-4 block"><Progress value={c.collected} max={c.target} label={`Dana terkumpul ${c.title}`} /></span>
              <span className="mt-2.5 flex flex-wrap justify-between gap-x-4 text-sm">
                <span><span className="font-bold">{rupiah(c.collected)}</span> dari {rupiah(c.target)}</span><span className="text-abu">{c.donorCount} donasi</span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
