"use server";
import { revalidatePath } from "next/cache";
import { fail, type ActionState } from "@/lib/action";
import { requireMember } from "@/lib/auth";
import { publish } from "@/lib/bus";
import { getMembership } from "@/lib/chat";
import { db } from "@/lib/db";
import { getPushKeys, isPushEndpoint, sendPush, subscriptionId } from "@/lib/push";
import { rateLimited } from "@/lib/rate-limit";

export async function markNotificationsRead() {
  const me = await requireMember();
  await db.notification.updateMany({ where: { userId: me.id, readAt: null }, data: { readAt: new Date() } });
  await db.notification.deleteMany({ where: { userId: me.id, createdAt: { lt: new Date(Date.now() - 90 * 86_400_000) } } });
  publish([me.id], { type: "notifications-read" });
}

export async function pushPublicKey() {
  await requireMember();
  return (await getPushKeys(db)).publicKey;
}

export async function savePushSubscription(sub: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }): Promise<ActionState> {
  const me = await requireMember();
  const endpoint = String(sub?.endpoint ?? ""), p256dh = String(sub?.keys?.p256dh ?? ""), auth = String(sub?.keys?.auth ?? "");
  if (!isPushEndpoint(endpoint) || !/^[\w-]{80,120}=*$/.test(p256dh) || !/^[\w-]{16,40}=*$/.test(auth)) return fail("Browser ini belum didukung untuk notifikasi.");
  const id = subscriptionId(endpoint);
  // Bila HP dipakai akun lain, langganan berpindah ke akun yang sedang masuk.
  const data = { userId: me.id, endpoint, p256dh, auth, seenAt: new Date() };
  await db.pushSubscription.upsert({ where: { id }, update: data, create: { id, ...data } });
  const extra = await db.pushSubscription.findMany({ where: { userId: me.id }, orderBy: { seenAt: "desc" }, skip: 10, select: { id: true } });
  if (extra.length) await db.pushSubscription.deleteMany({ where: { id: { in: extra.map((x) => x.id) } } });
  return { ok: true };
}

export async function removePushSubscription(endpoint: string) {
  const me = await requireMember();
  await db.pushSubscription.deleteMany({ where: { id: subscriptionId(String(endpoint)), userId: me.id } });
}

export async function testPush(): Promise<ActionState> {
  const me = await requireMember();
  if (rateLimited(`uji-push:${me.id}`, 5, 60_000)) return fail("Tunggu satu menit sebelum mencoba lagi.");
  const n = await sendPush(db, [me.id], { title: "Notifikasi aktif", body: "Pesan baru dan kabar penting akan muncul seperti ini.", href: "/notifikasi", tag: "uji" });
  return n ? { ok: true, message: "Notifikasi percobaan dikirim" } : fail("Notifikasi percobaan gagal dikirim. Matikan lalu aktifkan lagi.");
}

export async function setMuted(conversationId: string, muted: boolean): Promise<ActionState> {
  const me = await requireMember();
  const m = await getMembership(db, String(conversationId), me.id);
  if (!m) return fail("Chat tidak ditemukan.");
  await db.conversationMember.update({ where: { conversationId_userId: { conversationId: m.conversationId, userId: me.id } }, data: { muted: Boolean(muted) } });
  revalidatePath(`/chat/${m.conversationId}`);
  return { ok: true, message: muted ? "Chat dibisukan" : "Notifikasi chat aktif kembali" };
}
