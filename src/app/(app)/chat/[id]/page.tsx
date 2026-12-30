import { notFound } from "next/navigation";
import { ChatThread } from "@/components/chat-thread";
import { requireMember } from "@/lib/auth";
import { getMembership, getMessages } from "@/lib/chat";
import { db } from "@/lib/db";
import { toViewer } from "@/lib/viewer";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember();
  const m = await getMembership(db, (await params).id, me.id);
  if (!m) notFound();
  const c = m.conversation;
  const otherRow = c.isGroup ? undefined : c.members.find((x) => x.userId !== me.id);
  const { status, ...other } = otherRow?.user ?? { status: null };
  const initial = await getMessages(db, m);
  return (
    <ChatThread
      key={c.id}
      id={c.id}
      me={toViewer(me)}
      isGroup={c.isGroup}
      title={c.isGroup ? (c.name ?? "Grup") : (otherRow?.user.name ?? "Alumni")}
      photo={c.isGroup ? c.photo : (otherRow?.user.photo ?? null)}
      other={otherRow ? (other as Omit<typeof otherRow.user, "status">) : null}
      memberCount={c.members.length}
      initial={initial}
      muted={m.muted}
      otherReadAt={otherRow?.lastReadAt.toISOString() ?? null}
      closed={!c.isGroup && status !== "APPROVED" ? "Akun alumni ini sudah tidak aktif." : undefined}
    />
  );
}
