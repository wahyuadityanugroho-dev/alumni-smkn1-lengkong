/** Memakai database dari .env; data ujinya dibuat dan dihapus sendiri. Tidak ada push yang benar-benar dikirim. */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, expect, it } from "vitest";
import { notify } from "../src/lib/notify";
import { getPushKeys, isPushEndpoint, sendPush, subscriptionId } from "../src/lib/push";

const db = new PrismaClient();
const tag = `push-${Date.now()}`;
const users: string[] = [];
let majorId = "";
const sub = (userId: string, name: string, seenAt = new Date()) => {
  const endpoint = `https://fcm.googleapis.com/fcm/send/${tag}-${name}`;
  return db.pushSubscription.create({ data: { id: subscriptionId(endpoint), userId, endpoint, p256dh: "p", auth: "a", seenAt } });
};

beforeAll(async () => {
  majorId = (await db.major.create({ data: { code: "P" + tag.slice(-8), name: tag } })).id;
  for (const status of ["APPROVED", "APPROVED", "SUSPENDED"] as const)
    users.push((await db.user.create({ data: { name: tag, email: `${tag}-${users.length}@contoh.test`, passwordHash: "x", graduationYear: 2020, majorId, status } })).id);
}, 30_000);
afterAll(async () => {
  await db.user.deleteMany({ where: { id: { in: users } } });
  await db.major.deleteMany({ where: { id: majorId } });
  await db.$disconnect();
});

it("hanya menerima endpoint layanan push resmi", () => {
  for (const ok of ["https://fcm.googleapis.com/fcm/send/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-sg2p.notify.windows.com/w/?token=x", "https://web.push.apple.com/x"]) expect(isPushEndpoint(ok), ok).toBe(true);
  for (const bad of ["http://fcm.googleapis.com/x", "https://127.0.0.1/x", "https://fcm.googleapis.com.jahat.com/x", "https://jahat.com/?fcm.googleapis.com", "https://fcm.googleapis.com:8443/x", "https://a@fcm.googleapis.com/x", "https://xpush.apple.com/x", "bukan url"]) expect(isPushEndpoint(bad), bad).toBe(false);
});

it("kunci push dibuat sekali walau diminta bersamaan", async () => {
  const k = await Promise.all([getPushKeys(db), getPushKeys(db), getPushKeys(db)]);
  expect(new Set(k.map((x) => x.publicKey)).size).toBe(1);
  expect(await db.pushKey.count()).toBe(1);
});

it("melewati akun diblokir dan perangkat lama, serta membuang langganan mati", async () => {
  await sub(users[0], "hidup");
  await sub(users[0], "mati");
  await sub(users[1], "kedaluwarsa", new Date(Date.now() - 40 * 86_400_000));
  await sub(users[2], "diblokir");
  const called: string[] = [];
  const send = (async (s: { endpoint: string }) => {
    called.push(s.endpoint.split(`${tag}-`)[1]);
    if (s.endpoint.endsWith("mati")) throw Object.assign(new Error("gone"), { statusCode: 410 });
  }) as unknown as Parameters<typeof sendPush>[3];
  expect(await sendPush(db, users, { title: "t", body: "b", href: "/" }, send)).toBe(1);
  expect(called.sort()).toEqual(["hidup", "mati"]);
  expect(await db.pushSubscription.count({ where: { userId: users[0] } })).toBe(1);
});

it("tidak memberi tahu pelaku sendiri dan tidak menggandakan suka", async () => {
  const like = { type: "SUKA" as const, actorId: users[0], text: "suka", href: "/postingan/x", dedupeKey: `${tag}:suka` };
  await notify(db, [users[0]], like);
  await notify(db, [users[1]], like);
  await notify(db, [users[1]], like);
  expect(await db.notification.count({ where: { userId: users[0] } })).toBe(0);
  expect(await db.notification.count({ where: { userId: users[1] } })).toBe(1);
});
