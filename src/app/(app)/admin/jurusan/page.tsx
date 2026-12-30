import { deleteMajor, saveMajor } from "@/actions/admin";
import { ActionButton } from "@/components/action-button";
import { ActionForm, Input, Submit } from "@/components/form";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function Page() {
  await requireAdmin();
  const majors = await db.major.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { users: true } } } });
  return (
    <div className="max-w-2xl space-y-4">
      <PageTitle title="Jurusan">Kode tampil di badge alumni, nama tampil di formulir pendaftaran.</PageTitle>
      <ActionForm action={saveMajor} className="panel space-y-4 p-4 sm:p-5">
        <h2 className="font-bold">Tambah jurusan</h2>
        <div className="grid gap-4 sm:grid-cols-[110px_1fr]"><Input name="code" label="Kode" maxLength={10} placeholder="TKJ" /><Input name="name" label="Nama jurusan" maxLength={120} placeholder="Teknik Komputer dan Jaringan" /></div>
        <Submit>Tambah jurusan</Submit>
      </ActionForm>
      <ul className="panel divide-y divide-garis">{majors.map((m) => (
        <li key={m.id} className="p-4 sm:p-5">
          <ActionForm key={m.code + m.name} action={saveMajor} className="space-y-3">
            <input type="hidden" name="id" value={m.id} />
            <div className="grid gap-4 sm:grid-cols-[110px_1fr]"><Input name="code" label="Kode" defaultValue={m.code} maxLength={10} /><Input name="name" label="Nama jurusan" defaultValue={m.name} maxLength={120} /></div>
            <div className="flex flex-wrap items-center gap-2">
              <Submit className="btn btn-quiet">Simpan</Submit>
              {m._count.users === 0 ? <ActionButton className="btn btn-danger" action={deleteMajor.bind(null, m.id)} confirm={{ title: `Hapus jurusan ${m.name}?`, body: "Jurusan akan hilang dari formulir pendaftaran.", button: "Hapus" }}>Hapus</ActionButton> : <span className="text-sm text-abu">Dipakai {m._count.users} alumni</span>}
            </div>
          </ActionForm>
        </li>
      ))}</ul>
    </div>
  );
}
