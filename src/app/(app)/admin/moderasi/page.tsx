import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { setJobHidden, setPostHidden } from "@/actions/admin";
import { deletePost } from "@/actions/feed";
import { deleteJob } from "@/actions/jobs";
import { ActionButton } from "@/components/action-button";
import { Pager, pageNumber } from "@/components/pager";
import { Empty, PageTitle, PersonRow, Tag } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { JOB_TYPES, POST_CATEGORIES } from "@/lib/constants";
import { db } from "@/lib/db";
import { personSelect } from "@/lib/feed";
import { fileUrl, timeAgo } from "@/lib/format";

const SIZE = 20;
export default async function Page({ searchParams }: { searchParams: Promise<{ jenis?: string; hal?: string }> }) {
  await requireAdmin();
  const p = await searchParams;
  const jobs = p.jenis === "lowongan";
  const page = pageNumber(p.hal);
  const range = { orderBy: { createdAt: "desc" as const }, skip: (page - 1) * SIZE, take: SIZE };
  const [items, total] = jobs
    ? await Promise.all([
        db.job.findMany({ ...range, include: { poster: { select: personSelect } } }).then((r) => r.map((j) => ({ id: j.id, hidden: j.hidden, at: j.createdAt, person: j.poster, label: JOB_TYPES[j.type], title: `${j.title}, ${j.company}`, body: j.description, image: null as string | null }))),
        db.job.count(),
      ])
    : await Promise.all([
        db.post.findMany({ ...range, include: { author: { select: personSelect } } }).then((r) => r.map((x) => ({ id: x.id, hidden: x.hidden, at: x.createdAt, person: x.author, label: POST_CATEGORIES[x.category], title: null as string | null, body: x.content, image: x.image }))),
        db.post.count(),
      ]);
  return (
    <>
      <PageTitle title="Moderasi konten">Sembunyikan untuk menarik sementara, hapus untuk menghilangkan selamanya.</PageTitle>
      <nav aria-label="Jenis konten" className="flex gap-2 px-4 sm:px-0">
        <Link href="/admin/moderasi" className="tab" aria-current={!jobs ? "page" : undefined}>Postingan</Link>
        <Link href="/admin/moderasi?jenis=lowongan" className="tab" aria-current={jobs ? "page" : undefined}>Lowongan</Link>
      </nav>
      {items.length ? (
        <ul className="panel divide-y divide-garis">{items.map((x) => (
          <li key={x.id} className="space-y-3 p-4 sm:p-5">
            <PersonRow person={x.person} note={timeAgo(x.at)} />
            <div className="flex gap-2"><Tag tone="biru">{x.label}</Tag>{x.hidden && <Tag tone="merah">Disembunyikan</Tag>}</div>
            {x.title && <Link href={`/lowongan/${x.id}`} className="block font-bold hover:underline">{x.title}</Link>}
            <p className="line-clamp-4 max-w-prose whitespace-pre-line text-sm [overflow-wrap:anywhere]">{x.body}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {x.image && <img src={fileUrl(x.image)} alt="Foto postingan" loading="lazy" className="max-h-48 rounded-lg" />}
            <div className="flex flex-wrap gap-2">
              <ActionButton action={(jobs ? setJobHidden : setPostHidden).bind(null, x.id, !x.hidden)}>{x.hidden ? "Tampilkan kembali" : "Sembunyikan"}</ActionButton>
              <ActionButton className="btn btn-danger" action={(jobs ? deleteJob : deletePost).bind(null, x.id)} confirm={{ title: "Hapus konten ini?", body: "Konten tidak bisa dikembalikan setelah dihapus.", button: "Hapus" }}>Hapus</ActionButton>
            </div>
          </li>
        ))}</ul>
      ) : <Empty icon={ShieldCheck} title="Belum ada konten" />}
      <Pager page={page} pages={Math.ceil(total / SIZE)} path="/admin/moderasi" params={{ ...p }} />
    </>
  );
}
