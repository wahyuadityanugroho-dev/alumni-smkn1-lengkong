import type { JobType, Prisma } from "@prisma/client";
import { BriefcaseBusiness, MapPin, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/filter-bar";
import { Pager, pageNumber } from "@/components/pager";
import { Empty, PageTitle, Patch, Tag } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { JOB_TYPES } from "@/lib/constants";
import { db } from "@/lib/db";
import { personSelect } from "@/lib/feed";
import { salaryRange, timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Bursa kerja" };
const SIZE = 15;

export default async function Page({ searchParams }: { searchParams: Promise<{ cari?: string; tipe?: string; hal?: string }> }) {
  await requireMember();
  const p = await searchParams;
  const page = pageNumber(p.hal);
  const type = p.tipe && Object.hasOwn(JOB_TYPES, p.tipe) ? (p.tipe as JobType) : undefined;
  const where: Prisma.JobWhereInput = {
    hidden: false,
    isOpen: true,
    type,
    ...(p.cari && { OR: [{ title: { contains: p.cari } }, { company: { contains: p.cari } }, { location: { contains: p.cari } }] }),
  };
  const [jobs, total] = await Promise.all([
    db.job.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * SIZE, take: SIZE, include: { poster: { select: personSelect } } }),
    db.job.count({ where }),
  ]);
  return (
    <div className="max-w-3xl space-y-4">
      <PageTitle title="Bursa kerja" action={<Link href="/lowongan/baru" className="btn btn-primary"><Plus className="size-5" aria-hidden />Pasang lowongan</Link>}>
        Lowongan dan proyek dari sesama alumni
      </PageTitle>
      <FilterBar query={p.cari ?? ""} placeholder="Cari posisi, perusahaan, atau lokasi" filters={[
        { name: "tipe", label: "Semua tipe kerja", value: type ?? "", options: Object.entries(JOB_TYPES).map(([value, label]) => ({ value, label })) },
      ]} />
      {jobs.length ? (
        <ul className="panel divide-y divide-garis overflow-hidden">
          {jobs.map((j) => {
            const pay = salaryRange(j.salaryMin, j.salaryMax);
            return (
              <li key={j.id}>
                <Link href={`/lowongan/${j.id}`} className="row-link block p-4 sm:p-5">
                  <span className="flex items-start justify-between gap-3">
                    <span><span className="block text-lg font-bold leading-snug">{j.title}</span><span className="block text-sm">{j.company}</span></span>
                    <Tag tone="biru">{JOB_TYPES[j.type]}</Tag>
                  </span>
                  <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-abu">
                    <span className="flex items-center gap-1"><MapPin className="size-4" aria-hidden />{j.location}</span>
                    {pay && <span className="font-semibold text-tinta">{pay}</span>}
                  </span>
                  <span className="mt-3 flex flex-wrap items-center gap-2 text-sm text-abu">
                    Dari {j.poster.name} <Patch code={j.poster.major.code} year={j.poster.graduationYear} className="!text-xs" /> <span className="ml-auto text-xs">{timeAgo(j.createdAt)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty icon={BriefcaseBusiness} title="Belum ada lowongan yang cocok">Tempat kerja Anda sedang mencari orang? <Link href="/lowongan/baru" className="link">Pasang lowongannya</Link></Empty>
      )}
      <Pager page={page} pages={Math.ceil(total / SIZE)} path="/lowongan" params={{ ...p }} />
    </div>
  );
}
