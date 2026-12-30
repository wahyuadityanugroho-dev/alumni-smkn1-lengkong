import { MessagesSquare } from "lucide-react";
import Link from "next/link";
import { Composer, Feed } from "@/components/feed";
import { InstallPrompt } from "@/components/install-prompt";
import { PushPrompt } from "@/components/push";
import { Avatar, DateBlock, Empty, PersonRow, Tag } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { POST_CATEGORIES, type PostCategoryKey } from "@/lib/constants";
import { db } from "@/lib/db";
import { getFeed, personSelect } from "@/lib/feed";
import { dayNumber, daysLeft, greeting, monthShort, timeWib } from "@/lib/format";
import { toViewer } from "@/lib/viewer";

export default async function Home({ searchParams }: { searchParams: Promise<{ kategori?: string }> }) {
  const me = await requireMember();
  const { kategori } = await searchParams;
  const category = kategori && Object.hasOwn(POST_CATEGORIES, kategori) ? (kategori as PostCategoryKey) : undefined;
  const mates = { status: "APPROVED" as const, graduationYear: me.graduationYear, id: { not: me.id } };
  const [feed, event, cohort, cohortCount] = await Promise.all([
    getFeed(me.id, { category }),
    db.event.findFirst({ where: { startsAt: { gt: new Date() } }, orderBy: { startsAt: "asc" }, include: { _count: { select: { rsvps: true } } } }),
    db.user.findMany({ where: mates, orderBy: { createdAt: "desc" }, take: 8, select: personSelect }),
    db.user.count({ where: mates }),
  ]);
  const person = toViewer(me);

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_280px] xl:gap-8">
      <div className="min-w-0 max-w-2xl space-y-3">
        <div className="px-4 pb-1 sm:px-0">
          <h1 className="text-[1.65rem] font-extrabold leading-tight tracking-tight">{greeting()}, {me.name.split(" ")[0]}</h1>
          <p className="mt-1 text-abu">{cohortCount ? `${cohortCount} teman lulusan ${me.graduationYear} ada di sini` : `Anda lulusan ${me.graduationYear} pertama di sini`}</p>
        </div>
        {cohort.length > 0 && (
          <ul aria-label="Teman seangkatan" className="no-bar flex gap-4 overflow-x-auto px-4 py-1 xl:hidden">
            {cohort.map((p) => (
              <li key={p.id} className="w-16 shrink-0">
                <Link href={`/direktori/${p.id}`} className="flex flex-col items-center gap-1.5 transition-transform active:scale-90">
                  <span className="rounded-full p-0.5 ring-2 ring-marka"><Avatar name={p.name} photo={p.photo} year={p.graduationYear} size={56} /></span>
                  <span className="w-full truncate text-center text-xs font-semibold">{p.name.split(" ")[0]}</span>
                </Link>
              </li>
            ))}
            {cohortCount > cohort.length && <li className="shrink-0 self-center"><Link href={`/direktori?angkatan=${me.graduationYear}`} className="link text-sm">Lihat semua</Link></li>}
          </ul>
        )}
        <InstallPrompt />
        <PushPrompt />
        {event && (
          <Link href={`/kegiatan/event/${event.id}`} className="panel row-link flex items-center gap-4 p-4 xl:hidden">
            <DateBlock day={dayNumber(event.startsAt)} month={monthShort(event.startsAt)} />
            <span className="min-w-0 flex-1">
              <span className="block font-bold leading-snug">{event.title}</span>
              <span className="block truncate text-sm text-abu">{timeWib(event.startsAt)}, {event._count.rsvps} alumni hadir</span>
            </span>
            <Tag tone="kuning">{daysLeft(event.startsAt)}</Tag>
          </Link>
        )}
        <Composer me={person} />
        <nav aria-label="Saring postingan" className="no-bar flex gap-2 overflow-x-auto px-4 py-1 sm:px-0">
          {[["", "Semua"], ...Object.entries(POST_CATEGORIES)].map(([key, label]) => (
            <Link key={key} href={key ? `/?kategori=${key}` : "/"} scroll={false} className="tab" aria-current={(category ?? "") === key ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
        <Feed
          key={`${category}-${feed.posts.at(-1)?.id}`}
          initial={feed}
          me={person}
          category={category}
          empty={<Empty icon={MessagesSquare} title="Belum ada postingan di sini">Jadilah yang pertama berbagi kabar dengan teman alumni.</Empty>}
        />
      </div>
      <aside className="sticky top-22 hidden space-y-4 self-start xl:block">
        {event && (
          <section className="panel p-4">
            <h2 className="mb-3 font-bold">Acara terdekat</h2>
            <Link href={`/kegiatan/event/${event.id}`} className="flex gap-3">
              <DateBlock day={dayNumber(event.startsAt)} month={monthShort(event.startsAt)} />
              <span className="min-w-0 text-sm"><span className="block font-bold leading-snug">{event.title}</span><span className="mt-1 block text-abu">{event._count.rsvps} alumni hadir</span></span>
            </Link>
          </section>
        )}
        <section className="panel p-4">
          <h2 className="mb-3 font-bold">Teman lulusan {me.graduationYear}</h2>
          {cohort.length ? (
            <>
              <ul className="space-y-4">{cohort.slice(0, 5).map((p) => <li key={p.id}><PersonRow person={p} size={38} /></li>)}</ul>
              <Link href={`/direktori?angkatan=${me.graduationYear}`} className="link mt-4 inline-block text-sm">Lihat {cohortCount} teman seangkatan</Link>
            </>
          ) : <p className="text-sm text-abu">Belum ada teman seangkatan yang bergabung. Ajak mereka mendaftar.</p>}
        </section>
      </aside>
    </div>
  );
}
