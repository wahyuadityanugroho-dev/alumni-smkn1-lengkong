import { notFound } from "next/navigation";
import Link from "next/link";
import { deleteEvent, saveEvent } from "@/actions/events";
import { ActionButton } from "@/components/action-button";
import { BackLink } from "@/components/back-link";
import { ActionForm, Checkbox, Input, PhotoInput, Submit, Textarea } from "@/components/form";
import { PageTitle, PersonRow } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { personSelect } from "@/lib/feed";
import { toWibInput } from "@/lib/format";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const e = id === "baru" ? null : await db.event.findUnique({ where: { id }, include: { rsvps: { orderBy: { createdAt: "asc" }, include: { user: { select: personSelect } } } } });
  if (!e && id !== "baru") notFound();
  return (
    <div className="max-w-2xl space-y-4">
      <BackLink href="/admin/event">Kelola event</BackLink>
      <PageTitle title={e ? "Edit event" : "Buat event"} />
      <ActionForm action={saveEvent} className="panel space-y-5 p-5">
        {e && <input type="hidden" name="id" value={e.id} />}
        <Input name="title" label="Nama acara" defaultValue={e?.title} maxLength={150} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input name="startsAt" label="Mulai (WIB)" type="datetime-local" defaultValue={e ? toWibInput(e.startsAt) : ""} />
          <Input name="endsAt" label="Selesai (WIB)" optional type="datetime-local" defaultValue={e?.endsAt ? toWibInput(e.endsAt) : ""} />
        </div>
        <Input name="location" label="Lokasi" defaultValue={e?.location} maxLength={200} placeholder="Aula SMKN 1 Lengkong, atau Online" />
        <Input name="onlineUrl" label="Tautan acara online" optional defaultValue={e?.onlineUrl ?? ""} />
        <Input name="quota" label="Kuota peserta" optional inputMode="numeric" defaultValue={e?.quota ?? ""} hint="Kosongkan bila tidak dibatasi" />
        <Textarea name="description" label="Deskripsi" rows={7} defaultValue={e?.description} maxLength={5000} />
        <PhotoInput label={e?.cover ? "Ganti foto sampul" : "Pilih foto sampul"} hint="Opsional" />
        {!e && <Checkbox name="announce" label="Kirim notifikasi ke semua alumni" defaultChecked />}
        <div className="flex flex-wrap gap-2"><Submit>Simpan event</Submit><Link href="/admin/event" className="btn btn-quiet">Batal</Link></div>
      </ActionForm>
      {e && (
        <>
          <section className="space-y-3">
            <h2 className="px-4 font-bold sm:px-0">Daftar hadir ({e.rsvps.length})</h2>
            {e.rsvps.length > 0 ? <ul className="panel grid gap-4 p-4 sm:grid-cols-2">{e.rsvps.map((r) => <li key={r.userId}><PersonRow person={r.user} size={38} /></li>)}</ul> : <p className="panel p-4 text-sm text-abu">Belum ada yang mendaftar.</p>}
          </section>
          <div className="px-4 sm:px-0"><ActionButton className="btn btn-danger" action={deleteEvent.bind(null, e.id)} confirm={{ title: "Hapus event ini?", body: `Daftar hadir ${e.rsvps.length} orang ikut terhapus dan tidak bisa dikembalikan.`, button: "Hapus" }}>Hapus event</ActionButton></div>
        </>
      )}
    </div>
  );
}
