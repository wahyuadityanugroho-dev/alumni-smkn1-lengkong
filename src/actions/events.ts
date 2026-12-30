"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { fail, parseForm, withUpload, type ActionState } from "@/lib/action";
import { requireAdmin, requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateLong } from "@/lib/format";
import { alumniIds, notify } from "@/lib/notify";
import { joinEvent } from "@/lib/rsvp";
import { removeImage, saveImage } from "@/lib/upload";
import { eventSchema } from "@/lib/validation";

const refresh = () => {
  revalidatePath("/kegiatan", "layout");
  revalidatePath("/admin", "layout");
  revalidatePath("/");
};

export async function setRsvp(eventId: string, attending: boolean): Promise<ActionState> {
  const me = await requireMember();
  const id = String(eventId);
  if (!attending) {
    await db.eventRsvp.deleteMany({ where: { eventId: id, userId: me.id } });
    refresh();
    return { ok: true, message: "Kehadiran dibatalkan" };
  }
  const result = await joinEvent(db, id, me.id);
  refresh();
  if (result === "PENUH") return fail("Kuota acara sudah penuh.");
  if (result === "SELESAI") return fail("Acara ini sudah selesai.");
  if (result === "TIDAK_ADA") return fail("Acara tidak ditemukan.");
  return { ok: true, message: "Anda terdaftar hadir" };
}

export async function saveEvent(form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const { data, state } = parseForm(eventSchema, form);
  if (!data) return state;
  const id = form.get("id")?.toString();
  const existing = id ? await db.event.findUnique({ where: { id } }) : null;
  if (id && !existing) return fail("Acara tidak ditemukan.");
  return withUpload(async () => {
    const cover = await saveImage(form.get("photo"), "event");
    const values = { ...data, ...(cover && { cover }) };
    if (existing) {
      await db.event.update({ where: { id: existing.id }, data: values });
      if (cover) await removeImage(existing.cover);
    } else {
      const e = await db.event.create({ data: { ...values, createdById: me.id } });
      if (form.get("announce")) after(async () => notify(db, await alumniIds(db), { type: "EVENT", actorId: me.id, text: `${e.title}, ${dateLong(e.startsAt)}`, href: `/kegiatan/event/${e.id}`, push: "Event baru" }));
    }
    refresh();
    return { ok: true, message: "Acara disimpan", redirectTo: "/admin/event" };
  });
}

export async function deleteEvent(id: string): Promise<ActionState> {
  await requireAdmin();
  const event = await db.event.findUnique({ where: { id: String(id) } });
  if (event) {
    await db.event.delete({ where: { id: event.id } });
    await db.notification.deleteMany({ where: { href: `/kegiatan/event/${event.id}` } });
    await removeImage(event.cover);
  }
  refresh();
  return { ok: true, message: "Acara dihapus", redirectTo: "/admin/event" };
}
