import type { NotificationType, PrismaClient } from "@prisma/client";
import { publish } from "./bus";
import type { ChatMessage } from "./chat-types";
import { sendPush } from "./push";

type Notice = {
  type: NotificationType;
  text: string;
  href: string;
  actorId?: string;
  /** Hanya untuk satu penerima; notifikasi dengan kunci yang sama tidak dibuat dua kali. */
  dedupeKey?: string;
  /** Judul di HP. Bila kosong, notifikasi hanya muncul di dalam aplikasi. */
  push?: string;
};

export async function notify(db: PrismaClient, userIds: string[], { push, ...n }: Notice) {
  try {
    const to = [...new Set(userIds)].filter((id) => id !== n.actorId);
    if (!to.length) return;
    const data = { ...n, text: n.text.slice(0, 300) };
    let created = 0;
    for (let i = 0; i < to.length; i += 500)
      created += (await db.notification.createMany({ data: to.slice(i, i + 500).map((userId) => ({ ...data, userId })), skipDuplicates: true })).count;
    if (!created) return;
    publish(to, { type: "notification", text: data.text, toast: Boolean(push) });
    if (push) await sendPush(db, to, { title: push, body: data.text, href: n.href, tag: n.dedupeKey });
  } catch (e) {
    console.error("Notifikasi gagal:", e);
  }
}

export const adminIds = async (db: PrismaClient) =>
  (await db.user.findMany({ where: { role: "ADMIN", status: "APPROVED" }, select: { id: true } })).map((u) => u.id);
export const alumniIds = async (db: PrismaClient) =>
  (await db.user.findMany({ where: { status: "APPROVED" }, select: { id: true } })).map((u) => u.id);

/** Pesan chat tidak masuk pusat notifikasi karena sudah punya hitungan sendiri di menu Chat. */
export async function pushChat(db: PrismaClient, m: ChatMessage, group: string | null) {
  const members = await db.conversationMember.findMany({ where: { conversationId: m.conversationId, muted: false, userId: { not: m.sender.id } }, select: { userId: true } });
  const body = m.content || "Mengirim foto";
  return sendPush(db, members.map((x) => x.userId), {
    title: group ?? m.sender.name,
    body: group ? `${m.sender.name.split(" ")[0]}: ${body}` : body,
    href: `/chat/${m.conversationId}`,
    tag: `chat:${m.conversationId}`,
  });
}
