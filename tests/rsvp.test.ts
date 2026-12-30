/** Memakai database dari .env; data ujinya dibuat dan dihapus sendiri. */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, expect, it } from "vitest";
import { joinEvent } from "../src/lib/rsvp";

const db = new PrismaClient();
const tag = `uji-${Date.now()}`;
let users: string[] = [], majorId = "", full = "", past = "";

beforeAll(async () => {
  majorId = (await db.major.create({ data: { code: tag.slice(-9), name: tag } })).id;
  for (let i = 0; i < 12; i++) users.push((await db.user.create({ data: { name: tag, email: `${tag}-${i}@contoh.test`, passwordHash: "x", graduationYear: 2020, majorId } })).id);
  const base = { title: tag, description: tag, location: tag, createdById: users[0] };
  full = (await db.event.create({ data: { ...base, quota: 5, startsAt: new Date(Date.now() + 86_400_000) } })).id;
  past = (await db.event.create({ data: { ...base, startsAt: new Date(Date.now() - 86_400_000) } })).id;
}, 30_000);
afterAll(async () => {
  await db.event.deleteMany({ where: { title: tag } });
  await db.user.deleteMany({ where: { name: tag } });
  await db.major.deleteMany({ where: { id: majorId } });
  await db.$disconnect();
});

it("12 pendaftar bersamaan tidak melewati kuota 5", async () => {
  const r = await Promise.all(users.map((u) => joinEvent(db, full, u)));
  expect(r.filter((x) => x === "OK")).toHaveLength(5);
  expect(r.filter((x) => x === "PENUH")).toHaveLength(7);
  expect(await db.eventRsvp.count({ where: { eventId: full } })).toBe(5);
}, 30_000);
it("acara lampau ditolak", async () => expect(await joinEvent(db, past, users[0])).toBe("SELESAI"));
