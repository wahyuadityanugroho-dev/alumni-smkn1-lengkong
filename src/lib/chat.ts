import type { Prisma, PrismaClient } from "@prisma/client";
import { publish } from "./bus";
import type { ChatMessage, ChatSummary } from "./chat-types";

export const MAX_GROUP = 256;
export const MESSAGE_PAGE = 40;

const personSelect = {
  id: true, name: true, photo: true, graduationYear: true, jobTitle: true, company: true, major: { select: { code: true } },
} satisfies Prisma.UserSelect;
const messageInclude = { sender: { select: personSelect } } satisfies Prisma.MessageInclude;
type Row = Prisma.MessageGetPayload<{ include: typeof messageInclude }>;

export const toMessage = (m: Row, nonce?: string): ChatMessage => ({
  id: m.id,
  conversationId: m.conversationId,
  sender: m.sender,
  content: m.deletedAt ? "" : m.content,
  image: m.deletedAt ? null : m.image,
  isSystem: m.isSystem,
  deleted: Boolean(m.deletedAt),
  createdAt: m.createdAt.toISOString(),
  ...(nonce && { nonce }),
});

/** Semua akses chat melewati pemeriksaan ini; null berarti bukan anggota. */
export const getMembership = (db: PrismaClient, conversationId: string, userId: string) =>
  db.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
    include: {
      conversation: {
        include: { members: { orderBy: { joinedAt: "asc" }, include: { user: { select: { ...personSelect, status: true } } } } },
      },
    },
  });
export type Membership = NonNullable<Awaited<ReturnType<typeof getMembership>>>;

export async function getMessages(db: PrismaClient, m: { conversationId: string; joinedAt: Date }, before?: string) {
  const rows = await db.message.findMany({
    where: { conversationId: m.conversationId, createdAt: { gte: m.joinedAt } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: MESSAGE_PAGE + 1,
    ...(before && { cursor: { id: before }, skip: 1 }),
    include: messageInclude,
  });
  return { messages: rows.slice(0, MESSAGE_PAGE).reverse().map((r) => toMessage(r)), more: rows.length > MESSAGE_PAGE };
}

export async function unreadCounts(db: PrismaClient, userId: string) {
  const rows = await db.$queryRaw<{ id: string; n: bigint }[]>`
    SELECT cm.conversationId AS id, COUNT(*) AS n
    FROM ConversationMember cm
    JOIN Message m ON m.conversationId = cm.conversationId AND m.createdAt > cm.lastReadAt AND m.createdAt >= cm.joinedAt
    WHERE cm.userId = ${userId} AND m.senderId <> cm.userId AND m.isSystem = 0 AND m.deletedAt IS NULL
    GROUP BY cm.conversationId`;
  return new Map(rows.map((r) => [r.id, Number(r.n)]));
}

export async function listConversations(db: PrismaClient, userId: string): Promise<ChatSummary[]> {
  const [rows, unread] = await Promise.all([
    db.conversationMember.findMany({
      where: { userId, conversation: { OR: [{ isGroup: true }, { messages: { some: {} } }] } },
      orderBy: { conversation: { lastMessageAt: "desc" } },
      take: 200,
      include: {
        conversation: {
          include: {
            _count: { select: { members: true } },
            messages: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 1, include: { sender: { select: { id: true, name: true } } } },
          },
        },
      },
    }),
    unreadCounts(db, userId),
  ]);
  const others = await db.conversationMember.findMany({
    where: { conversationId: { in: rows.filter((r) => !r.conversation.isGroup).map((r) => r.conversationId) }, userId: { not: userId } },
    select: { conversationId: true, user: { select: personSelect } },
  });
  const personOf = new Map(others.map((o) => [o.conversationId, o.user]));
  return rows.map(({ conversation: c, joinedAt }) => {
    const person = c.isGroup ? null : (personOf.get(c.id) ?? null);
    const last = c.messages[0] && c.messages[0].createdAt >= joinedAt ? c.messages[0] : undefined;
    const body = !last ? "" : last.deletedAt ? "Pesan dihapus" : last.content || (last.image ? "Foto" : "");
    const who = !last || last.isSystem ? "" : last.senderId === userId ? "Anda: " : c.isGroup ? `${last.sender.name.split(" ")[0]}: ` : "";
    return {
      id: c.id,
      isGroup: c.isGroup,
      title: c.isGroup ? (c.name ?? "Grup") : (person?.name ?? "Alumni"),
      photo: c.isGroup ? c.photo : (person?.photo ?? null),
      person,
      memberCount: c._count.members,
      unread: unread.get(c.id) ?? 0,
      lastAt: c.lastMessageAt.toISOString(),
      preview: (who + body).slice(0, 140),
    };
  });
}

/** Satu chat pribadi per pasangan, juga saat keduanya menekan tombol bersamaan. */
export async function openDirect(db: PrismaClient, me: string, other: string) {
  const directKey = [me, other].sort().join(":");
  const found = await db.conversation.findUnique({ where: { directKey }, select: { id: true } });
  if (found) return found.id;
  try {
    return (await db.conversation.create({ data: { directKey, members: { create: [{ userId: me }, { userId: other }] } }, select: { id: true } })).id;
  } catch (e) {
    const winner = await db.conversation.findUnique({ where: { directKey }, select: { id: true } });
    if (winner) return winner.id;
    throw e;
  }
}

export async function postMessage(
  db: PrismaClient,
  data: { conversationId: string; senderId: string; content: string; image?: string | null; isSystem?: boolean },
  nonce?: string,
) {
  const createdAt = new Date();
  const [row, conversation] = await db.$transaction([
    db.message.create({ data: { ...data, createdAt }, include: messageInclude }),
    db.conversation.update({ where: { id: data.conversationId }, data: { lastMessageAt: createdAt }, select: { isGroup: true, name: true, members: { select: { userId: true } } } }),
  ]);
  const message = toMessage(row, nonce);
  publish(conversation.members.map((m) => m.userId), { type: "message", message, title: conversation.isGroup ? conversation.name : null });
  return message;
}

/**
 * Keluar atau dikeluarkan dari grup. Baris grup dikunci agar grup tidak pernah tersisa
 * tanpa pengelola saat dua orang keluar bersamaan.
 */
export async function removeMember(db: PrismaClient, conversationId: string, userId: string) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM Conversation WHERE id = ${conversationId} FOR UPDATE`;
    const { count } = await tx.conversationMember.deleteMany({ where: { conversationId, userId } });
    if (!count) return "TIDAK_ADA" as const;
    const rest = await tx.conversationMember.findMany({ where: { conversationId }, orderBy: [{ isAdmin: "desc" }, { joinedAt: "asc" }], take: 1 });
    if (!rest.length) {
      await tx.conversation.delete({ where: { id: conversationId } });
      return "KOSONG" as const;
    }
    if (!rest[0].isAdmin)
      await tx.conversationMember.update({ where: { conversationId_userId: { conversationId, userId: rest[0].userId } }, data: { isAdmin: true } });
    return "OK" as const;
  }, { isolationLevel: "ReadCommitted" });
}
