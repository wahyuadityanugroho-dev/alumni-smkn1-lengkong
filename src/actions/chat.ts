"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { fail, parseForm, withUpload, type ActionState } from "@/lib/action";
import { requireMember } from "@/lib/auth";
import { publish } from "@/lib/bus";
import { getMembership, MAX_GROUP, openDirect, postMessage, removeMember } from "@/lib/chat";
import type { ChatMessage } from "@/lib/chat-types";
import { db } from "@/lib/db";
import { personSelect } from "@/lib/feed";
import { notify, pushChat } from "@/lib/notify";
import { rateLimited } from "@/lib/rate-limit";
import { removeImage, saveImage, UploadError } from "@/lib/upload";
import { groupSchema, messageSchema } from "@/lib/validation";

const first = (name: string) => name.split(" ")[0];
const gone = () => fail("Chat tidak ditemukan atau Anda bukan anggotanya.");
const notManager = () => fail("Hanya pengelola grup yang bisa melakukan ini.");

async function group(id: string) {
  const me = await requireMember();
  const m = await getMembership(db, String(id), me.id);
  return { me, m: m?.conversation.isGroup ? m : null };
}
const ids = (m: { conversation: { members: { userId: string }[] } }) => m.conversation.members.map((x) => x.userId);

export async function startChat(userId: string): Promise<ActionState> {
  const me = await requireMember();
  if (userId === me.id) return fail("Anda tidak bisa mengirim pesan ke diri sendiri.");
  if (rateLimited(`chat-baru:${me.id}`, 40, 60 * 60_000)) return fail("Terlalu banyak chat baru. Coba lagi satu jam lagi.");
  const other = await db.user.findFirst({ where: { id: String(userId), status: "APPROVED" }, select: { id: true } });
  if (!other) return fail("Alumni ini tidak bisa dihubungi.");
  return { ok: true, redirectTo: `/chat/${await openDirect(db, me.id, other.id)}` };
}

export async function sendMessage(conversationId: string, nonce: string, form: FormData): Promise<{ message?: ChatMessage; error?: string }> {
  const me = await requireMember();
  const m = await getMembership(db, String(conversationId), me.id);
  if (!m) return { error: "Anda bukan anggota chat ini lagi." };
  if (!m.conversation.isGroup && m.conversation.members.some((x) => x.user.status !== "APPROVED"))
    return { error: "Akun alumni ini sudah tidak aktif." };
  if (rateLimited(`pesan:${me.id}`, 60, 60_000)) return { error: "Terlalu cepat. Tunggu sebentar lalu kirim lagi." };
  const text = messageSchema.safeParse(form.get("content") ?? "");
  if (!text.success) return { error: text.error.issues[0].message };
  try {
    const image = await saveImage(form.get("photo"), "chat");
    if (!text.data && !image) return { error: "Pesan masih kosong." };
    const message = await postMessage(db, { conversationId: m.conversationId, senderId: me.id, content: text.data, image }, String(nonce).slice(0, 40));
    after(() => pushChat(db, message, m.conversation.isGroup ? (m.conversation.name ?? "Grup") : null));
    return { message };
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
    throw e;
  }
}

export async function markRead(conversationId: string) {
  const me = await requireMember();
  const m = await getMembership(db, String(conversationId), me.id);
  if (!m) return;
  // Memakai waktu pesan terakhir, bukan jam sekarang, agar pesan yang baru masuk tidak ikut dianggap terbaca.
  const last = await db.message.findFirst({ where: { conversationId: m.conversationId }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  if (!last || last.createdAt <= m.lastReadAt) return;
  await db.conversationMember.updateMany({ where: { conversationId: m.conversationId, userId: me.id, lastReadAt: { lt: last.createdAt } }, data: { lastReadAt: last.createdAt } });
  publish(m.conversation.isGroup ? [me.id] : ids(m), { type: "read", conversationId: m.conversationId, userId: me.id, at: last.createdAt.toISOString() });
}

export async function deleteMessage(messageId: string): Promise<ActionState> {
  const me = await requireMember();
  const msg = await db.message.findFirst({ where: { id: String(messageId), senderId: me.id, isSystem: false } });
  const m = msg && (await getMembership(db, msg.conversationId, me.id));
  if (!msg || !m) return fail("Pesan tidak ditemukan.");
  await db.message.update({ where: { id: msg.id }, data: { content: "", image: null, deletedAt: new Date() } });
  await removeImage(msg.image);
  publish(ids(m), { type: "deleted", conversationId: msg.conversationId, messageId: msg.id });
  return { ok: true };
}

/** Tanpa kata kunci, teman seangkatan ditampilkan lebih dulu. */
export async function searchPeople(query: string, conversationId?: string) {
  const me = await requireMember();
  const q = String(query).trim().slice(0, 60);
  return db.user.findMany({
    where: {
      status: "APPROVED",
      id: { not: me.id },
      ...(q ? { OR: [{ name: { contains: q } }, { major: { code: q } }, ...(/^\d{4}$/.test(q) ? [{ graduationYear: Number(q) }] : [])] } : { graduationYear: me.graduationYear }),
      ...(conversationId && { conversations: { none: { conversationId: String(conversationId) } } }),
    },
    orderBy: { name: "asc" },
    take: 30,
    select: personSelect,
  });
}

const memberIds = (form: FormData) => [...new Set(form.getAll("members").map(String))].slice(0, MAX_GROUP);
const activeUsers = (list: string[], except: string) =>
  db.user.findMany({ where: { id: { in: list, not: except }, status: "APPROVED" }, select: { id: true, name: true } });

const invited = (people: { id: string }[], me: { id: string; name: string }, id: string, name: string) =>
  after(() => notify(db, people.map((p) => p.id), { type: "GRUP", actorId: me.id, text: `${me.name} menambahkan Anda ke grup ${name}`, href: `/chat/${id}`, push: name }));

export async function createGroup(form: FormData): Promise<ActionState> {
  const me = await requireMember();
  const { data, state } = parseForm(groupSchema, form);
  if (!data) return state;
  const people = await activeUsers(memberIds(form), me.id);
  if (!people.length) return fail("Pilih minimal satu anggota.");
  if (people.length >= MAX_GROUP) return fail(`Grup maksimal ${MAX_GROUP} anggota.`);
  if (rateLimited(`grup:${me.id}`, 10, 60 * 60_000)) return fail("Terlalu banyak grup baru. Coba lagi satu jam lagi.");
  return withUpload(async () => {
    const photo = await saveImage(form.get("photo"), "avatar");
    const c = await db.conversation.create({
      data: { isGroup: true, name: data.name, photo, members: { create: [{ userId: me.id, isAdmin: true }, ...people.map((p) => ({ userId: p.id }))] } },
    });
    await postMessage(db, { conversationId: c.id, senderId: me.id, content: `${me.name} membuat grup ini`, isSystem: true });
    invited(people, me, c.id, data.name);
    return { ok: true, message: "Grup dibuat", redirectTo: `/chat/${c.id}` };
  });
}

export async function updateGroup(form: FormData): Promise<ActionState> {
  const { me, m } = await group(String(form.get("id")));
  if (!m) return gone();
  if (!m.isAdmin) return notManager();
  const { data, state } = parseForm(groupSchema, form);
  if (!data) return state;
  return withUpload(async () => {
    const photo = await saveImage(form.get("photo"), "avatar");
    await db.conversation.update({ where: { id: m.conversationId }, data: { name: data.name, ...(photo && { photo }) } });
    if (photo) await removeImage(m.conversation.photo);
    if (data.name !== m.conversation.name)
      await postMessage(db, { conversationId: m.conversationId, senderId: me.id, content: `${first(me.name)} mengganti nama grup menjadi ${data.name}`, isSystem: true });
    publish(ids(m), { type: "changed", conversationId: m.conversationId });
    revalidatePath(`/chat/${m.conversationId}`, "layout");
    return { ok: true, message: "Grup disimpan", redirectTo: `/chat/${m.conversationId}` };
  });
}

export async function addMembers(form: FormData): Promise<ActionState> {
  const { me, m } = await group(String(form.get("id")));
  if (!m) return gone();
  if (!m.isAdmin) return notManager();
  const inside = new Set(ids(m));
  const people = (await activeUsers(memberIds(form), me.id)).filter((p) => !inside.has(p.id));
  if (!people.length) return fail("Pilih minimal satu anggota.");
  if (inside.size + people.length > MAX_GROUP) return fail(`Grup maksimal ${MAX_GROUP} anggota.`);
  await db.conversationMember.createMany({ data: people.map((p) => ({ conversationId: m.conversationId, userId: p.id })), skipDuplicates: true });
  const names = people.slice(0, 3).map((p) => first(p.name)).join(", ") + (people.length > 3 ? ` dan ${people.length - 3} lainnya` : "");
  await postMessage(db, { conversationId: m.conversationId, senderId: me.id, content: `${first(me.name)} menambahkan ${names}`, isSystem: true });
  invited(people, me, m.conversationId, m.conversation.name ?? "Grup");
  revalidatePath(`/chat/${m.conversationId}`, "layout");
  return { ok: true, message: "Anggota ditambahkan", redirectTo: `/chat/${m.conversationId}/info` };
}

export async function kickMember(conversationId: string, userId: string): Promise<ActionState> {
  const { me, m } = await group(conversationId);
  if (!m) return gone();
  if (!m.isAdmin) return notManager();
  const target = m.conversation.members.find((x) => x.userId === userId);
  if (!target || userId === me.id) return fail("Anggota tidak ditemukan.");
  await removeMember(db, m.conversationId, userId);
  await postMessage(db, { conversationId: m.conversationId, senderId: me.id, content: `${first(me.name)} mengeluarkan ${target.user.name}`, isSystem: true });
  publish([userId], { type: "changed", conversationId: m.conversationId });
  revalidatePath(`/chat/${m.conversationId}`, "layout");
  return { ok: true, message: `${target.user.name} dikeluarkan` };
}

export async function makeManager(conversationId: string, userId: string): Promise<ActionState> {
  const { m } = await group(conversationId);
  if (!m) return gone();
  if (!m.isAdmin) return notManager();
  const { count } = await db.conversationMember.updateMany({ where: { conversationId: m.conversationId, userId: String(userId) }, data: { isAdmin: true } });
  if (!count) return fail("Anggota tidak ditemukan.");
  revalidatePath(`/chat/${m.conversationId}`, "layout");
  return { ok: true, message: "Pengelola ditambahkan" };
}

export async function leaveGroup(conversationId: string): Promise<ActionState> {
  const { me, m } = await group(conversationId);
  if (!m) return gone();
  const result = await removeMember(db, m.conversationId, me.id);
  if (result === "OK") await postMessage(db, { conversationId: m.conversationId, senderId: me.id, content: `${me.name} keluar dari grup`, isSystem: true });
  publish([me.id], { type: "changed", conversationId: m.conversationId });
  return { ok: true, message: "Anda keluar dari grup", redirectTo: "/chat" };
}
