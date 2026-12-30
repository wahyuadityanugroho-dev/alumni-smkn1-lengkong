import { setAdmin } from "@/actions/admin";
import { ActionButton } from "@/components/action-button";
import { CreateAdmin, PromoteAdmin } from "@/components/admin-team";
import { ResetPassword } from "@/components/reset-password";
import { PageTitle, PersonRow, Tag } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { personSelect } from "@/lib/feed";
import { getMajorOptions, yearOptions } from "@/lib/options";

export default async function Page() {
  const me = await requireAdmin();
  const [team, majors] = await Promise.all([
    db.user.findMany({ where: { role: "ADMIN" }, orderBy: { name: "asc" }, select: { ...personSelect, email: true, status: true } }),
    getMajorOptions(),
  ]);
  return (
    <div className="space-y-4">
      <PageTitle title="Tim admin">{team.length} orang mengelola aplikasi ini. Semua admin memiliki hak yang sama.</PageTitle>
      <ul className="panel divide-y divide-garis">
        {team.map(({ email, status, ...u }) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
            <PersonRow person={u} note={email} />
            <div className="flex flex-wrap items-center gap-2">
              {status !== "APPROVED" && <Tag tone="merah">Tidak aktif</Tag>}
              {u.id === me.id ? <Tag tone="biru">Anda</Tag> : (
                <>
                  <ResetPassword id={u.id} name={u.name} />
                  <ActionButton className="btn btn-danger" action={setAdmin.bind(null, u.id, false)} confirm={{ title: `Cabut hak admin ${u.name}?`, body: "Akunnya tetap aktif sebagai alumni biasa.", button: "Cabut" }}>Cabut admin</ActionButton>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className="panel p-5"><h2 className="text-lg font-bold">Angkat alumni</h2><p className="mb-4 text-sm text-abu">Pilih alumni yang sudah terdaftar.</p><PromoteAdmin /></section>
        <section className="panel p-5"><h2 className="text-lg font-bold">Buat akun baru</h2><p className="mb-4 text-sm text-abu">Untuk guru atau staf yang belum terdaftar. Kata sandi sementara dibuat otomatis.</p><CreateAdmin years={yearOptions()} majors={majors} /></section>
      </div>
    </div>
  );
}
