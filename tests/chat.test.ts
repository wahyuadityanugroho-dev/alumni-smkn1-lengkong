/** Memakai database dari .env; data ujinya dibuat dan dihapus sendiri. */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, expect, it } from "vitest";
import { subscribe } from "../src/lib/bus";
import { getMembership, getMessages, listConversations, openDirect, postMessage, removeMember, unreadCounts } from "../src/lib/chat";
import type { ChatEvent } from "../src/lib/chat-types";

const db = new PrismaClient();
const tag = `chat-${Date.now()}`;
const users: string[] = [];
let majorId = "";
const wait = () => new Promise((r) => setTimeout(r, 5));

beforeAll(async () => {
  majorId = (await db.major.create({ data: { code: "C" + tag.slice(-8), name: tag } })).id;
  for (let i = 0; i < 4; i++) users.push((await db.user.create({ data: { name: `Uji ${i}`, email: `${tag}-${i}@contoh.test`, passwordHash: "x", graduationYear: 2020, majorId, status: "APPROVED" } })).id);
}, 30_000);
afterAll(async () => {
  await db.conversation.deleteMany({ where: { OR: [{ name: tag }, { members: { some: { userId: { in: users } } } }] } });
  await db.user.deleteMany({ where: { id: { in: users } } });
  await db.major.deleteMany({ where: { id: majorId } });
  await db.$disconnect();
});
const makeGroup = (members: string[]) =>
  db.conversation.create({ data: { isGroup: true, name: tag, members: { create: members.map((userId, i) => ({ userId, isAdmin: i === 0 })) } } });

it("membuka chat pribadi bersamaan dari dua arah menghasilkan satu percakapan", async () => {
  const [a, b] = users;
  const ids = await Promise.all([openDirect(db, a, b), openDirect(db, b, a), openDirect(db, a, b), openDirect(db, b, a)]);
  expect(new Set(ids).size).toBe(1);
});

it("pesan sampai ke anggota saja, terhitung belum dibaca, dan orang luar tidak punya akses", async () => {
  const [a, b, c] = users;
  const id = await openDirect(db, a, b);
  const got: Record<string, ChatEvent[]> = { [b]: [], [c]: [] };
  const stop = [b, c].map((x) => subscribe(x, { send: (e) => got[x].push(e), close: () => {} }));
  await wait();
  await postMessage(db, { conversationId: id, senderId: a, content: "Halo" }, "n1");
  stop.forEach((s) => s());
  expect(got[b]).toHaveLength(1);
  expect(got[b][0]).toMatchObject({ type: "message", message: { content: "Halo", nonce: "n1" } });
  expect(got[c]).toHaveLength(0);
  expect((await unreadCounts(db, b)).get(id)).toBe(1);
  expect((await unreadCounts(db, a)).get(id)).toBeUndefined();
  expect((await listConversations(db, b))[0]).toMatchObject({ id, title: "Uji 0", unread: 1, preview: "Halo" });
  expect(await getMembership(db, id, c)).toBeNull();
});

it("anggota baru tidak melihat pesan sebelum bergabung", async () => {
  const [a, b, c] = users;
  const g = await makeGroup([a, b]);
  await wait();
  await postMessage(db, { conversationId: g.id, senderId: a, content: "rahasia lama" });
  await wait();
  await db.conversationMember.create({ data: { conversationId: g.id, userId: c } });
  await wait();
  await postMessage(db, { conversationId: g.id, senderId: a, content: "selamat datang" });
  const seen = await getMessages(db, (await getMembership(db, g.id, c))!);
  expect(seen.messages.map((m) => m.content)).toEqual(["selamat datang"]);
});

it("grup selalu punya pengelola dan terhapus saat kosong, walau keluar bersamaan", async () => {
  const g = await makeGroup(users);
  await removeMember(db, g.id, users[0]);
  expect(await db.conversationMember.count({ where: { conversationId: g.id, isAdmin: true } })).toBe(1);
  await Promise.all(users.slice(1).map((u) => removeMember(db, g.id, u)));
  expect(await db.conversation.findUnique({ where: { id: g.id } })).toBeNull();
});

it("pesan lama dimuat per halaman tanpa celah atau duplikat", async () => {
  const [a, b] = users;
  const g = await makeGroup([a, b]);
  const t = Date.now() + 1000;
  await db.message.createMany({ data: Array.from({ length: 95 }, (_, i) => ({ conversationId: g.id, senderId: a, content: String(i), createdAt: new Date(t + Math.floor(i / 3)) })) });
  const m = (await getMembership(db, g.id, b))!;
  const all: string[] = [];
  for (let before: string | undefined, more = true; more; ) {
    const page = await getMessages(db, m, before);
    all.unshift(...page.messages.map((x) => x.id));
    before = page.messages[0].id;
    more = page.more;
  }
  expect(all).toHaveLength(95);
  expect(new Set(all).size).toBe(95);
});
