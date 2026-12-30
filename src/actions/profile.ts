"use server";
import { revalidatePath } from "next/cache";
import { fail, parseForm, withUpload, type ActionState } from "@/lib/action";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import { removeImage, saveImage } from "@/lib/upload";
import { profileSchema } from "@/lib/validation";

export async function updateProfile(form: FormData): Promise<ActionState> {
  const me = await requireMember();
  const { data, state } = parseForm(profileSchema, form);
  if (!data) return state;
  if (!(await db.major.findUnique({ where: { id: data.majorId } })))
    return fail("Periksa kembali isian yang ditandai.", { majorId: "Pilih jurusan" });
  return withUpload(async () => {
    const photo = await saveImage(form.get("photo"), "avatar");
    await db.user.update({ where: { id: me.id }, data: { ...data, ...(photo && { photo }) } });
    if (photo) await removeImage(me.photo);
    revalidatePath("/", "layout");
    return { ok: true, message: "Profil disimpan", redirectTo: "/profil" };
  });
}
