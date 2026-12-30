import { CalendarDays, CheckCircle2, MapPin, UsersRound, Video } from "lucide-react";
import { notFound } from "next/navigation";
import { setRsvp } from "@/actions/events";
import { ActionButton } from "@/components/action-button";
import { BackLink } from "@/components/back-link";
import { PersonRow, Prose } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import { personSelect } from "@/lib/feed";
import { dateLong, fileUrl, timeWib } from "@/lib/format";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember();
  const { id } = await params;
  const event = await db.event.findUnique({
    where: { id },
    include: { _count: { select: { rsvps: true } }, rsvps: { orderBy: { createdAt: "desc" }, take: 60, include: { user: { select: personSelect } } } },
  });
  if (!event) notFound();
  const going = Boolean(await db.eventRsvp.findUnique({ where: { eventId_userId: { eventId: id, userId: me.id } } }));
  const count = event._count.rsvps;
  const over = (event.endsAt ?? event.startsAt) < new Date();
  const full = event.quota !== null && count >= event.quota;
  const sameDay = event.endsAt && dateLong(event.endsAt) === dateLong(event.startsAt);
  return (
    <div className="max-w-2xl space-y-4">
      <BackLink href="/kegiatan">Event alumni</BackLink>
      <article className="panel overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {event.cover && <img src={fileUrl(event.cover)} alt="" className="aspect-[2/1] w-full object-cover" />}
        <div className="space-y-5 p-5">
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight">{event.title}</h1>
          <ul className="space-y-2.5 text-sm">
            <li className="flex gap-2.5"><CalendarDays className="size-5 shrink-0 text-abu" aria-hidden /><span>{dateLong(event.startsAt)}, {timeWib(event.startsAt)}{event.endsAt && ` sampai ${sameDay ? "" : dateLong(event.endsAt) + ", "}${timeWib(event.endsAt)}`}</span></li>
            <li className="flex gap-2.5"><MapPin className="size-5 shrink-0 text-abu" aria-hidden />{event.location}</li>
            {event.onlineUrl && <li className="flex gap-2.5"><Video className="size-5 shrink-0 text-abu" aria-hidden /><a className="link break-all" href={event.onlineUrl} target="_blank" rel="noopener noreferrer">Buka tautan acara</a></li>}
            <li className="flex gap-2.5"><UsersRound className="size-5 shrink-0 text-abu" aria-hidden />{count} alumni terdaftar{event.quota !== null && `, sisa ${Math.max(0, event.quota - count)} tempat`}</li>
          </ul>
          {over ? <p className="rounded-lg bg-lantai p-4 text-sm font-semibold">Acara ini sudah selesai.</p> : going ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-hijau-soft p-4">
              <p className="flex items-center gap-2 font-semibold text-hijau-tua"><CheckCircle2 className="size-5" aria-hidden />Anda terdaftar hadir</p>
              <ActionButton action={setRsvp.bind(null, id, false)}>Batalkan kehadiran</ActionButton>
            </div>
          ) : full ? <p className="rounded-lg bg-merah-soft p-4 text-sm font-semibold">Kuota sudah penuh. Tempat terbuka lagi bila ada yang membatalkan.</p>
            : <ActionButton festive action={setRsvp.bind(null, id, true)} className="btn btn-primary w-full">Daftar hadir</ActionButton>}
          <Prose text={event.description} />
        </div>
      </article>
      {count > 0 && (
        <section className="space-y-3">
          <h2 className="px-4 font-bold sm:px-0">Yang akan hadir</h2>
          <ul className="panel grid gap-4 p-4 sm:grid-cols-2">{event.rsvps.map((r) => <li key={r.userId}><PersonRow person={r.user} size={38} /></li>)}</ul>
          {count > event.rsvps.length && <p className="px-4 text-sm text-abu sm:px-0">Dan {count - event.rsvps.length} alumni lainnya</p>}
        </section>
      )}
    </div>
  );
}
