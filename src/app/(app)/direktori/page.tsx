import type { Prisma } from "@prisma/client";
import { MapPin, UserRoundSearch } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/filter-bar";
import { Pager, pageNumber } from "@/components/pager";
import { Avatar, Empty, PageTitle, Patch, workLine } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { DIRECTORY_PAGE_SIZE as SIZE } from "@/lib/constants";
import { db } from "@/lib/db";
import { personSelect } from "@/lib/feed";

export const metadata: Metadata = { title: "Direktori" };
type Params = { cari?: string; angkatan?: string; jurusan?: string; kota?: string; bidang?: string; hal?: string };

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  await requireMember();
  const p = await searchParams;
  const page = pageNumber(p.hal);
  const active = { status: "APPROVED" } satisfies Prisma.UserWhereInput;
  const where: Prisma.UserWhereInput = {
    ...active,
    ...(p.cari && { OR: [{ name: { contains: p.cari } }, { company: { contains: p.cari } }, { jobTitle: { contains: p.cari } }] }),
    ...(p.angkatan && { graduationYear: parseInt(p.angkatan, 10) || 0 }),
    ...(p.jurusan && { major: { code: p.jurusan } }),
    ...(p.kota && { city: p.kota }),
    ...(p.bidang && { industry: p.bidang }),
  };
  const [people, total, years, cities, industries, majors] = await Promise.all([
    db.user.findMany({ where, orderBy: [{ name: "asc" }, { id: "asc" }], skip: (page - 1) * SIZE, take: SIZE, select: { ...personSelect, city: true } }),
    db.user.count({ where }),
    db.user.findMany({ where: active, distinct: ["graduationYear"], select: { graduationYear: true }, orderBy: { graduationYear: "desc" } }),
    db.user.findMany({ where: { ...active, city: { not: null } }, distinct: ["city"], select: { city: true }, orderBy: { city: "asc" } }),
    db.user.findMany({ where: { ...active, industry: { not: null } }, distinct: ["industry"], select: { industry: true }, orderBy: { industry: "asc" } }),
    db.major.findMany({ orderBy: { name: "asc" } }),
  ]);
  const same = (v: string | number) => ({ value: String(v), label: String(v) });
  return (
    <>
      <PageTitle title="Direktori alumni">{total} alumni ditemukan</PageTitle>
      <FilterBar
        query={p.cari ?? ""}
        placeholder="Cari nama, pekerjaan, atau perusahaan"
        filters={[
          { name: "angkatan", label: "Semua angkatan", value: p.angkatan ?? "", options: years.map((y) => same(y.graduationYear)) },
          { name: "jurusan", label: "Semua jurusan", value: p.jurusan ?? "", options: majors.map((m) => ({ value: m.code, label: m.name })) },
          { name: "kota", label: "Semua kota", value: p.kota ?? "", options: cities.map((c) => same(c.city!)) },
          { name: "bidang", label: "Semua bidang", value: p.bidang ?? "", options: industries.map((i) => same(i.industry!)) },
        ]}
      />
      {people.length ? (
        <ul className="panel grid gap-1 p-2 md:grid-cols-2">
          {people.map((u) => (
            <li key={u.id}>
              <Link href={`/direktori/${u.id}`} className="row-link flex h-full gap-3.5 rounded-xl p-3">
                <Avatar name={u.name} photo={u.photo} year={u.graduationYear} size={56} />
                <span className="min-w-0">
                  <span className="block font-bold leading-snug">{u.name}</span>
                  <Patch code={u.major.code} year={u.graduationYear} className="my-1.5" />
                  {workLine(u) && <span className="block text-sm">{workLine(u)}</span>}
                  {u.city && <span className="mt-0.5 flex items-center gap-1 text-sm text-abu"><MapPin className="size-3.5" aria-hidden />{u.city}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty icon={UserRoundSearch} title="Tidak ada alumni yang cocok">Kurangi filter atau periksa ejaan nama. <Link href="/direktori" className="link">Hapus semua filter</Link></Empty>
      )}
      <Pager page={page} pages={Math.ceil(total / SIZE)} path="/direktori" params={{ ...p }} />
    </>
  );
}
