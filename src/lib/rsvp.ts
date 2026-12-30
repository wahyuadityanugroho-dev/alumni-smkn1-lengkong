import type { PrismaClient } from "@prisma/client";

/** Baris acara dikunci dulu agar dua pendaftar bersamaan tidak bisa melewati kuota. */
export async function joinEvent(db: PrismaClient, eventId: string, userId: string, now = new Date()) {
  return db.$transaction(async (tx) => {
    const [event] = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM Event WHERE id = ${eventId} FOR UPDATE`;
    if (!event) return "TIDAK_ADA" as const;
    const { quota, startsAt, endsAt } = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
    if ((endsAt ?? startsAt) < now) return "SELESAI" as const;
    if (await tx.eventRsvp.findUnique({ where: { eventId_userId: { eventId, userId } } })) return "OK" as const;
    if (quota !== null && (await tx.eventRsvp.count({ where: { eventId } })) >= quota) return "PENUH" as const;
    await tx.eventRsvp.create({ data: { eventId, userId } });
    return "OK" as const;
  }, { isolationLevel: "ReadCommitted", maxWait: 10_000, timeout: 15_000 });
}
