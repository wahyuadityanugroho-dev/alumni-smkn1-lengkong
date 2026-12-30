import { CalendarDays, Plus } from "lucide-react";
import Link from "next/link";
import { DateBlock, Empty, PageTitle, Tag } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateLong, dayNumber, monthShort } from "@/lib/format";

export default async function Page() {
  await requireAdmin();
  const events = await db.event.findMany({ orderBy: { startsAt: "desc" }, take: 100, include: { _count: { select: { rsvps: true } } } });
  return (
    <>
      <PageTitle title="Kelola event" action={<Link href="/admin/event/baru" className="btn btn-primary"><Plus className="size-5" aria-hidden />Buat event</Link>} />
      {events.length ? (
        <ul className="panel divide-y divide-garis overflow-hidden">{events.map((e) => (
          <li key={e.id}><Link href={`/admin/event/${e.id}`} className="flex items-center gap-4 p-4 row-link">
            <DateBlock day={dayNumber(e.startsAt)} month={monthShort(e.startsAt)} />
            <span className="min-w-0 flex-1"><span className="block font-bold leading-snug">{e.title}</span><span className="block text-sm text-abu">{dateLong(e.startsAt)}</span><span className="text-sm">{e._count.rsvps}{e.quota ? ` dari ${e.quota}` : ""} pendaftar</span></span>
            {(e.endsAt ?? e.startsAt) < new Date() && <Tag>Selesai</Tag>}
          </Link></li>
        ))}</ul>
      ) : <Empty icon={CalendarDays} title="Belum ada event">Buat event pertama, misalnya reuni atau pelatihan.</Empty>}
    </>
  );
}
