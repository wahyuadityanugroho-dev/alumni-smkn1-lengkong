import { notFound } from "next/navigation";
import { addMembers, kickMember, leaveGroup, makeManager, updateGroup } from "@/actions/chat";
import { ActionButton } from "@/components/action-button";
import { BackLink } from "@/components/back-link";
import { ActionForm, Input, PhotoInput, Submit } from "@/components/form";
import { GroupAvatar } from "@/components/group-avatar";
import { PeoplePicker } from "@/components/people-picker";
import { PersonRow, Tag } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { getMembership } from "@/lib/chat";
import { db } from "@/lib/db";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember();
  const m = await getMembership(db, (await params).id, me.id);
  if (!m?.conversation.isGroup) notFound();
  const c = m.conversation;
  return (
    <div className="max-w-xl space-y-4">
      <BackLink href={`/chat/${c.id}`}>Kembali ke grup</BackLink>
      <section className="panel flex items-center gap-4 p-5">
        <GroupAvatar photo={c.photo} size={72} />
        <div className="min-w-0"><h1 className="text-xl font-extrabold tracking-tight [overflow-wrap:anywhere]">{c.name}</h1><p className="text-sm text-abu">{c.members.length} anggota</p></div>
      </section>
      {m.isAdmin && (
        <>
          <details className="panel p-5"><summary className="cursor-pointer font-bold">Ubah nama atau foto</summary>
            <ActionForm action={updateGroup} className="mt-4 space-y-4"><input type="hidden" name="id" value={c.id} /><Input name="name" label="Nama grup" defaultValue={c.name ?? ""} maxLength={80} /><PhotoInput compact label="Ganti foto grup" /><div><Submit>Simpan grup</Submit></div></ActionForm>
          </details>
          <details className="panel p-5"><summary className="cursor-pointer font-bold">Tambah anggota</summary>
            <ActionForm key={c.members.length} action={addMembers} className="mt-4 space-y-4"><input type="hidden" name="id" value={c.id} /><PeoplePicker conversationId={c.id} /><Submit className="btn btn-primary w-full">Tambahkan ke grup</Submit></ActionForm>
          </details>
        </>
      )}
      <ul className="panel space-y-5 p-5">
        {c.members.map(({ user: { status: _status, ...user }, isAdmin }) => (
          <li key={user.id} className="space-y-2">
            <div className="flex items-center justify-between gap-2"><PersonRow person={user} />{isAdmin && <Tag tone="biru">Pengelola</Tag>}</div>
            {m.isAdmin && user.id !== me.id && (
              <div className="flex flex-wrap gap-2 pl-14">
                {!isAdmin && <ActionButton action={makeManager.bind(null, c.id, user.id)}>Jadikan pengelola</ActionButton>}
                <ActionButton className="btn btn-danger" action={kickMember.bind(null, c.id, user.id)} confirm={{ title: `Keluarkan ${user.name}?`, body: "Orang ini tidak bisa lagi membaca atau mengirim pesan di grup.", button: "Keluarkan" }}>Keluarkan</ActionButton>
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="px-4 sm:px-0"><ActionButton className="btn btn-danger" action={leaveGroup.bind(null, c.id)} confirm={{ title: "Keluar dari grup ini?", body: "Anda tidak akan menerima pesan grup lagi. Bila Anda satu-satunya pengelola, anggota terlama akan menggantikan.", button: "Keluar" }}>Keluar dari grup</ActionButton></div>
    </div>
  );
}
