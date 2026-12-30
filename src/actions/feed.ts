"use server";
import type { PostCategory } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { fail, parseForm, withUpload, type ActionState } from "@/lib/action";
import { requireMember } from "@/lib/auth";
import { POST_CATEGORIES } from "@/lib/constants";
import { db } from "@/lib/db";
import { getComments, getFeed, personSelect } from "@/lib/feed";
import { notify } from "@/lib/notify";
import { rateLimited } from "@/lib/rate-limit";
import { removeImage, saveImage } from "@/lib/upload";
import { commentSchema, postSchema } from "@/lib/validation";

export async function createPost(form: FormData): Promise<ActionState> {
  const me = await requireMember();
  const { data, state } = parseForm(postSchema, form);
  if (!data) return state;
  if (rateLimited(`post:${me.id}`, 10, 10 * 60_000)) return fail("Anda memposting terlalu cepat. Coba lagi sebentar lagi.");
  return withUpload(async () => {
    const image = await saveImage(form.get("photo"), "post");
    await db.post.create({ data: { ...data, image, authorId: me.id } });
    revalidatePath("/");
    return { ok: true, message: "Postingan diterbitkan" };
  });
}

export async function loadPosts(opts: { category?: string; authorId?: string; cursor: string }) {
  const me = await requireMember();
  const category =
    opts.category && Object.hasOwn(POST_CATEGORIES, opts.category) ? (opts.category as PostCategory) : undefined;
  return getFeed(me.id, {
    category,
    authorId: opts.authorId ? String(opts.authorId) : undefined,
    cursor: String(opts.cursor),
  });
}

const visiblePost = (id: string) =>
  db.post.findFirst({ where: { id: String(id), hidden: false }, select: { id: true, authorId: true, image: true } });

/** Menerima keadaan yang diinginkan, bukan "toggle", sehingga ketukan ganda tetap aman. */
export async function setLike(postId: string, liked: boolean) {
  const me = await requireMember();
  const post = await visiblePost(postId);
  if (!post) return { ok: false };
  if (liked) {
    await db.like.createMany({ data: [{ postId: post.id, userId: me.id }], skipDuplicates: true });
    after(() => notify(db, [post.authorId], { type: "SUKA", actorId: me.id, text: `${me.name} menyukai postingan Anda`, href: `/postingan/${post.id}`, dedupeKey: `suka:${post.id}:${me.id}` }));
  }
  else await db.like.deleteMany({ where: { postId: post.id, userId: me.id } });
  return { ok: true };
}

export async function listComments(postId: string) {
  await requireMember();
  return getComments(String(postId));
}

export async function addComment(postId: string, content: string) {
  const me = await requireMember();
  const text = commentSchema.safeParse(content);
  if (!text.success) return { error: text.error.issues[0].message };
  if (rateLimited(`komentar:${me.id}`, 30, 10 * 60_000)) return { error: "Terlalu banyak komentar. Coba lagi sebentar lagi." };
  const post = await visiblePost(postId);
  if (!post) return { error: "Postingan ini sudah tidak tersedia." };
  const comment = await db.comment.create({
    data: { postId: post.id, authorId: me.id, content: text.data },
    select: { id: true, content: true, createdAt: true, author: { select: personSelect } },
  });
  after(() => notify(db, [post.authorId], { type: "KOMENTAR", actorId: me.id, text: `${me.name} mengomentari postingan Anda: ${text.data.slice(0, 120)}`, href: `/postingan/${post.id}`, push: "Komentar baru" }));
  return { comment };
}

export async function deleteComment(id: string) {
  const me = await requireMember();
  const { count } = await db.comment.deleteMany({
    where: { id: String(id), ...(me.role !== "ADMIN" && { authorId: me.id }) },
  });
  return { ok: count > 0 };
}

export async function deletePost(id: string): Promise<ActionState> {
  const me = await requireMember();
  const post = await db.post.findUnique({ where: { id: String(id) } });
  if (!post) return { ok: true };
  if (post.authorId !== me.id && me.role !== "ADMIN") return fail("Anda tidak bisa menghapus postingan ini.");
  await db.post.delete({ where: { id: post.id } });
  await db.notification.deleteMany({ where: { href: `/postingan/${post.id}` } });
  await removeImage(post.image);
  revalidatePath("/");
  revalidatePath("/admin/moderasi");
  return { ok: true, message: "Postingan dihapus" };
}
