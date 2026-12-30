"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { fail, parseForm, withUpload, type ActionState } from "@/lib/action";
import { requireAdmin, requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupiah } from "@/lib/format";
import { adminIds, alumniIds, notify } from "@/lib/notify";
import { rateLimited } from "@/lib/rate-limit";
import { removeImage, saveImage } from "@/lib/upload";
import { campaignSchema, donationSchema, reasonSchema } from "@/lib/validation";

const refresh = () => {
  revalidatePath("/kegiatan", "layout");
  revalidatePath("/admin", "layout");
  revalidatePath("/");
};

export async function submitDonation(form: FormData): Promise<ActionState> {
  const me = await requireMember();
  const { data, state } = parseForm(donationSchema, form);
  if (!data) return state;
  const campaign = await db.campaign.findUnique({ where: { id: String(form.get("campaignId")) } });
  if (!campaign || !campaign.isOpen || (campaign.deadline && campaign.deadline < new Date()))
    return fail("Penggalangan dana ini sudah ditutup.");
  if (rateLimited(`donasi:${me.id}`, 10, 60 * 60_000)) return fail("Terlalu banyak kiriman. Coba lagi satu jam lagi.");
  return withUpload(async () => {
    const proof = await saveImage(form.get("photo"), "proof");
    if (!proof) return fail("Bukti transfer belum dipilih.", { photo: "Unggah foto atau tangkapan layar bukti transfer" });
    await db.donation.create({ data: { ...data, proof, campaignId: campaign.id, userId: me.id } });
    after(async () => notify(db, await adminIds(db), { type: "ADMIN", actorId: me.id, text: `${me.name} mengirim bukti donasi ${rupiah(data.amount)} untuk ${campaign.title}`, href: "/admin/donasi", push: "Bukti donasi baru" }));
    refresh();
    return { ok: true, message: "Bukti donasi terkirim", redirectTo: `/kegiatan/donasi/${campaign.id}` };
  });
}

export async function saveCampaign(form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const { data, state } = parseForm(campaignSchema, form);
  if (!data) return state;
  const id = form.get("id")?.toString();
  const existing = id ? await db.campaign.findUnique({ where: { id } }) : null;
  if (id && !existing) return fail("Kampanye tidak ditemukan.");
  return withUpload(async () => {
    const cover = await saveImage(form.get("photo"), "campaign");
    const values = { ...data, ...(cover && { cover }) };
    if (existing) {
      await db.campaign.update({ where: { id: existing.id }, data: values });
      if (cover) await removeImage(existing.cover);
    } else {
      const c = await db.campaign.create({ data: { ...values, createdById: me.id } });
      if (form.get("announce")) after(async () => notify(db, await alumniIds(db), { type: "DONASI", actorId: me.id, text: c.title, href: `/kegiatan/donasi/${c.id}`, push: "Galang dana baru" }));
    }
    refresh();
    return { ok: true, message: "Kampanye disimpan", redirectTo: "/admin/donasi" };
  });
}

export async function setCampaignOpen(id: string, isOpen: boolean): Promise<ActionState> {
  await requireAdmin();
  await db.campaign.update({ where: { id: String(id) }, data: { isOpen: Boolean(isOpen) } });
  refresh();
  return { ok: true, message: isOpen ? "Kampanye dibuka kembali" : "Kampanye ditutup" };
}

export async function deleteCampaign(id: string): Promise<ActionState> {
  await requireAdmin();
  const c = await db.campaign.findUnique({ where: { id: String(id) }, include: { _count: { select: { donations: true } } } });
  if (!c) return { ok: true, redirectTo: "/admin/donasi" };
  if (c._count.donations) return fail("Kampanye yang sudah memiliki donasi tidak bisa dihapus. Tutup saja kampanyenya.");
  await db.campaign.delete({ where: { id: c.id } });
  await removeImage(c.cover);
  refresh();
  return { ok: true, message: "Kampanye dihapus", redirectTo: "/admin/donasi" };
}

async function tellDonor(id: string, actorId: string) {
  const d = await db.donation.findUnique({ where: { id }, include: { campaign: { select: { title: true } } } });
  if (!d) return;
  const ok = d.status === "VERIFIED";
  await notify(db, [d.userId], {
    type: "DONASI", actorId, href: `/kegiatan/donasi/${d.campaignId}`, push: ok ? "Donasi terverifikasi" : "Bukti donasi ditolak",
    text: ok ? `Donasi ${rupiah(d.amount)} untuk ${d.campaign.title} sudah diterima. Terima kasih!` : `Bukti donasi ${rupiah(d.amount)} untuk ${d.campaign.title} ditolak: ${d.rejectReason}`,
  });
}

const decided = () => fail("Donasi ini sudah diproses admin lain.");

export async function verifyDonation(id: string): Promise<ActionState> {
  const me = await requireAdmin();
  const { count } = await db.donation.updateMany({
    where: { id: String(id), status: "PENDING" },
    data: { status: "VERIFIED", verifiedById: me.id, verifiedAt: new Date() },
  });
  refresh();
  if (count) after(() => tellDonor(String(id), me.id));
  return count ? { ok: true, message: "Donasi diverifikasi" } : decided();
}

export async function rejectDonation(id: string, reason: string): Promise<ActionState> {
  const me = await requireAdmin();
  const r = reasonSchema.safeParse(reason);
  if (!r.success) return fail(r.error.issues[0].message);
  const { count } = await db.donation.updateMany({
    where: { id: String(id), status: "PENDING" },
    data: { status: "REJECTED", rejectReason: r.data, verifiedById: me.id, verifiedAt: new Date() },
  });
  refresh();
  if (count) after(() => tellDonor(String(id), me.id));
  return count ? { ok: true, message: "Donasi ditolak" } : decided();
}
