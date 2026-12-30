import type { Prisma, UserStatus } from "@prisma/client";
import { MessageCircle, UserRoundCheck } from "lucide-react";
import Link from "next/link";
import { approveUser, rejectUser, setAdmin, suspendUser } from "@/actions/admin";
import { ActionButton } from "@/components/action-button";
import { FilterBar } from "@/components/filter-bar";
import { Pager, pageNumber } from "@/components/pager";
import { ResetPassword } from "@/components/reset-password";
import { Avatar, Empty, PageTitle, Patch, Tag, type Tone } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { USER_STATUS } from "@/lib/constants";
import { db } from "@/lib/db";
import { dateShort, waLink } from "@/lib/format";

const SIZE = 20;
const TONE: Record<UserStatus, Tone> = { PENDING: "kuning", APPROVED: "hijau", REJECTED: "merah", SUSPENDED: "merah" };

export default async function Page({ searchParams }: { searchParams: Promise<{ cari?: string; status?: string; hal?: string }> }) {
  const me = await requireAdmin();
  const p = await searchParams;
  const page = pageNumber(p.hal);
  const status = p.status && Object.hasOwn(USER_STATUS, p.status) ? (p.status as UserStatus) : undefined;
  const where: Prisma.UserWhereInput = { status, ...(p.cari && { OR: [{ name: { contains: p.cari } }, { email: { contains: p.cari } }] }) };
  const [users, total] = await Promise.all([
    db.user.findMany({ where, orderBy: [{ status: "asc" }, { createdAt: "desc" }], skip: (page - 1) * SIZE, take: SIZE, omit: { passwordHash: true }, include: { major: true } }),
    db.user.count({ where }),
  ]);
  return (
    <>
      <PageTitle title="Kelola alumni">{total} akun</PageTitle>
      <FilterBar key={status} query={p.cari ?? ""} placeholder="Cari nama atau email" filters={[{ name: "status", label: "Semua status", value: status ?? "", options: Object.entries(USER_STATUS).map(([value, label]) => ({ value, label })) }]} />
      {!users.length && <Empty icon={UserRoundCheck} title={status === "PENDING" ? "Semua pendaftar sudah diperiksa" : "Tidak ada akun yang cocok"} />}
      {users.length > 0 && (
        <ul className="panel divide-y divide-garis">
          {users.map((u) => (
            <li key={u.id} className="space-y-4 p-4 sm:p-5">
              <div className="flex gap-3">
                <Avatar name={u.name} photo={u.photo} year={u.graduationYear} />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="flex flex-wrap items-center gap-2"><span className="font-bold">{u.name}</span><Patch code={u.major.code} year={u.graduationYear} /><Tag tone={TONE[u.status]}>{USER_STATUS[u.status]}</Tag>{u.role === "ADMIN" && <Tag tone="biru">Admin</Tag>}</p>
                  <p className="text-sm text-abu [overflow-wrap:anywhere]">{u.email}, mendaftar {dateShort(u.createdAt)}</p>
                  {u.status !== "APPROVED" && <p className="text-sm">{u.major.name}. {u.verificationNote ? <>Keterangan: {u.verificationNote}</> : "Tidak menulis keterangan."}</p>}
                  {u.rejectReason && <p className="text-sm text-merah">Alasan ditolak: {u.rejectReason}</p>}
                </div>
              </div>
              {u.id === me.id ? <p className="text-sm text-abu">Ini akun Anda.</p> : (
                <div className="flex flex-wrap gap-2">
                  {u.status !== "APPROVED" && <ActionButton className="btn btn-primary" action={approveUser.bind(null, u.id)}>{u.status === "SUSPENDED" ? "Buka blokir" : "Setujui"}</ActionButton>}
                  {u.status === "PENDING" && <ActionButton className="btn btn-danger" action={rejectUser.bind(null, u.id)} reasonLabel="Alasan penolakan" confirm={{ title: `Tolak pendaftaran ${u.name}?`, body: "Alasan akan terlihat oleh pendaftar.", button: "Tolak" }}>Tolak</ActionButton>}
                  {u.whatsapp && <a className="btn btn-quiet" target="_blank" rel="noopener noreferrer" href={waLink(u.whatsapp)}><MessageCircle className="size-4" aria-hidden />WhatsApp</a>}
                  {u.status === "APPROVED" && (
                    <>
                      <Link className="btn btn-quiet" href={`/direktori/${u.id}`}>Lihat profil</Link>
                      <ActionButton action={setAdmin.bind(null, u.id, u.role !== "ADMIN")} confirm={{ title: u.role === "ADMIN" ? `Cabut hak admin ${u.name}?` : `Jadikan ${u.name} admin?`, body: u.role === "ADMIN" ? "Akun tetap aktif sebagai alumni biasa." : "Admin bisa mengelola semua akun, donasi, dan konten.", button: u.role === "ADMIN" ? "Cabut" : "Jadikan admin" }}>{u.role === "ADMIN" ? "Cabut admin" : "Jadikan admin"}</ActionButton>
                      <ResetPassword id={u.id} name={u.name} />
                      <ActionButton className="btn btn-danger" action={suspendUser.bind(null, u.id)} confirm={{ title: `Blokir ${u.name}?`, body: "Akun langsung keluar dan tidak bisa masuk sampai blokirnya dibuka.", button: "Blokir" }}>Blokir</ActionButton>
                    </>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} pages={Math.ceil(total / SIZE)} path="/admin/alumni" params={{ ...p }} />
    </>
  );
}
