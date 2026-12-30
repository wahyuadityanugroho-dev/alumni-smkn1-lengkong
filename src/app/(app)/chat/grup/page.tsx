import { createGroup } from "@/actions/chat";
import { BackLink } from "@/components/back-link";
import { ActionForm, Input, PhotoInput, Submit } from "@/components/form";
import { PeoplePicker } from "@/components/people-picker";
import { PageTitle } from "@/components/ui";
import { requireMember } from "@/lib/auth";
export default async function Page() {
  const me = await requireMember();
  return (
    <div className="max-w-xl space-y-4">
      <BackLink href="/chat">Chat</BackLink>
      <PageTitle title="Buat grup">Kumpulkan teman seangkatan, sejurusan, atau panitia acara.</PageTitle>
      <ActionForm action={createGroup} className="panel space-y-5 p-5">
        <Input name="name" label="Nama grup" maxLength={80} placeholder={`${me.major.code} ${me.graduationYear}`} />
        <PhotoInput compact label="Foto grup (opsional)" />
        <div><p className="mb-2 text-sm font-semibold">Anggota</p><PeoplePicker /></div>
        <Submit className="btn btn-primary w-full">Buat grup</Submit>
      </ActionForm>
    </div>
  );
}
