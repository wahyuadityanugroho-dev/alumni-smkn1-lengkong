import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupiah } from "@/lib/format";

export default async function Page() {
  await requireAdmin();
  const [alumni, pendingUsers, posts, jobs, events, donated, pendingDonations] = await Promise.all([
    db.user.count({ where: { status: "APPROVED" } }),
    db.user.count({ where: { status: "PENDING" } }),
    db.post.count({ where: { hidden: false } }),
    db.job.count({ where: { hidden: false, isOpen: true } }),
    db.event.count({ where: { startsAt: { gt: new Date() } } }),
    db.donation.aggregate({ where: { status: "VERIFIED" }, _sum: { amount: true }, _count: true }),
    db.donation.count({ where: { status: "PENDING" } }),
  ]);
  const todo = [
    { n: pendingUsers, text: "pendaftar menunggu verifikasi", href: "/admin/alumni?status=PENDING" },
    { n: pendingDonations, text: "bukti donasi perlu diperiksa", href: "/admin/donasi" },
  ].filter((t) => t.n > 0);
  const stats = [
    ["Alumni aktif", alumni, "/admin/alumni"],
    ["Postingan tampil", posts, "/admin/moderasi"],
    ["Lowongan dibuka", jobs, "/admin/moderasi?jenis=lowongan"],
    ["Event mendatang", events, "/admin/event"],
  ] as const;
  return (
    <>
      <PageTitle title="Ringkasan" />
      {todo.length ? (
        <ul className="panel divide-y divide-garis overflow-hidden">
          {todo.map((t) => (
            <li key={t.href}><Link href={t.href} className="flex items-center gap-4 bg-marka-soft p-4 hover:brightness-95">
              <span className="font-plat text-4xl font-semibold leading-none">{t.n}</span><span className="flex-1 font-semibold">{t.text}</span><ChevronRight className="size-5" aria-hidden />
            </Link></li>
          ))}
        </ul>
      ) : <p className="panel p-4 text-sm">Tidak ada yang menunggu verifikasi.</p>}
      <section className="panel p-5">
        <h2 className="text-sm text-abu">Total donasi terverifikasi</h2>
        <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{rupiah(donated._sum.amount ?? 0)}</p>
        <p className="mt-1 text-sm text-abu">dari {donated._count} donasi</p>
      </section>
      <dl className="panel grid grid-cols-2 gap-px overflow-hidden bg-garis! md:grid-cols-4">
        {stats.map(([label, n, href]) => (
          <Link key={label} href={href} className="flex flex-col-reverse bg-kartu p-4 row-link"><dt className="text-sm text-abu">{label}</dt><dd className="text-2xl font-extrabold tabular-nums">{n}</dd></Link>
        ))}
      </dl>
    </>
  );
}
