"use server";
import { revalidatePath } from "next/cache";
import { fail, parseForm, type ActionState } from "@/lib/action";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";
import { jobSchema } from "@/lib/validation";

export async function createJob(form: FormData): Promise<ActionState> {
  const me = await requireMember();
  const { data, state } = parseForm(jobSchema, form);
  if (!data) return state;
  if (rateLimited(`loker:${me.id}`, 10, 60 * 60_000)) return fail("Terlalu banyak lowongan dalam satu jam. Coba lagi nanti.");
  const job = await db.job.create({ data: { ...data, posterId: me.id } });
  revalidatePath("/lowongan");
  return { ok: true, message: "Lowongan diterbitkan", redirectTo: `/lowongan/${job.id}` };
}

async function editable(id: string) {
  const me = await requireMember();
  return db.job.findFirst({ where: { id: String(id), ...(me.role !== "ADMIN" && { posterId: me.id }) } });
}

export async function setJobOpen(id: string, isOpen: boolean): Promise<ActionState> {
  const job = await editable(id);
  if (!job) return fail("Lowongan tidak ditemukan.");
  await db.job.update({ where: { id: job.id }, data: { isOpen: Boolean(isOpen) } });
  revalidatePath("/lowongan", "layout");
  return { ok: true, message: isOpen ? "Lowongan dibuka kembali" : "Lowongan ditutup" };
}

export async function deleteJob(id: string): Promise<ActionState> {
  const job = await editable(id);
  if (!job) return fail("Lowongan tidak ditemukan.");
  await db.job.delete({ where: { id: job.id } });
  revalidatePath("/lowongan", "layout");
  revalidatePath("/admin/moderasi");
  return { ok: true, message: "Lowongan dihapus" };
}
