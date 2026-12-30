import { createHash } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { generateVAPIDKeys, sendNotification } from "web-push";
import { SESSION_DAYS } from "./session-token";

export type PushPayload = { title: string; body: string; href: string; tag?: string };

/** Endpoint datang dari browser, jadi dibatasi ke layanan push resmi agar server tidak bisa disuruh menghubungi alamat lain. */
const HOSTS = [/^fcm\.googleapis\.com$/, /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/, /^([a-z0-9-]+\.)+notify\.windows\.com$/, /^([a-z0-9-]+\.)*push\.apple\.com$/];
export function isPushEndpoint(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "https:" && !u.port && !u.username && v.length < 2000 && HOSTS.some((h) => h.test(u.hostname));
  } catch {
    return false;
  }
}
export const subscriptionId = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex");

let keys: Promise<{ publicKey: string; privateKey: string }> | undefined;
export function getPushKeys(db: PrismaClient) {
  keys ??= (async () => {
    // skipDuplicates membuat pembuatan pertama aman walau dipanggil bersamaan.
    if (!(await db.pushKey.count())) await db.pushKey.createMany({ data: [{ id: 1, ...generateVAPIDKeys() }], skipDuplicates: true });
    return db.pushKey.findUniqueOrThrow({ where: { id: 1 } });
  })().catch((e) => { keys = undefined; throw e; });
  return keys;
}

/** Tidak pernah melempar galat: kegagalan notifikasi tidak boleh menggagalkan pesan atau donasi. */
export async function sendPush(db: PrismaClient, userIds: string[], payload: PushPayload, send: typeof sendNotification = sendNotification) {
  try {
    if (!userIds.length) return 0;
    const subs = await db.pushSubscription.findMany({
      where: { userId: { in: userIds }, user: { status: "APPROVED" }, seenAt: { gt: new Date(Date.now() - SESSION_DAYS * 86_400_000) } },
    });
    if (!subs.length) return 0;
    const { publicKey, privateKey } = await getPushKeys(db);
    const app = process.env.APP_URL ?? "";
    const options = { TTL: 86_400, timeout: 10_000, urgency: "high" as const, vapidDetails: { subject: app.startsWith("https://") ? app : "https://example.com", publicKey, privateKey } };
    const body = JSON.stringify({ ...payload, title: payload.title.slice(0, 100), body: payload.body.slice(0, 200) });
    const dead: string[] = [];
    let sent = 0;
    for (let i = 0; i < subs.length; i += 25)
      await Promise.all(subs.slice(i, i + 25).map(async (s) => {
        try {
          await send({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, options);
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) dead.push(s.id);
          else console.error("Push gagal:", code ?? (e as Error).message);
        }
      }));
    if (dead.length) await db.pushSubscription.deleteMany({ where: { id: { in: dead } } });
    return sent;
  } catch (e) {
    console.error("Push gagal:", e);
    return 0;
  }
}
