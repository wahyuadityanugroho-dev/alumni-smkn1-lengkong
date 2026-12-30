import "server-only";
import type { PostCategory, Prisma } from "@prisma/client";
import { FEED_PAGE_SIZE } from "./constants";
import { db } from "./db";

export const personSelect = {
  id: true,
  name: true,
  photo: true,
  graduationYear: true,
  jobTitle: true,
  company: true,
  major: { select: { code: true } },
} satisfies Prisma.UserSelect;

export async function getFeed(
  userId: string,
  opts: { category?: PostCategory; authorId?: string; cursor?: string; id?: string } = {},
) {
  const rows = await db.post.findMany({
    where: { id: opts.id, hidden: false, category: opts.category, authorId: opts.authorId, author: { status: "APPROVED" } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: FEED_PAGE_SIZE + 1,
    ...(opts.cursor && { cursor: { id: opts.cursor }, skip: 1 }),
    select: {
      id: true,
      content: true,
      image: true,
      category: true,
      createdAt: true,
      author: { select: personSelect },
      likes: { where: { userId }, select: { userId: true } },
      _count: { select: { likes: true, comments: true } },
    },
  });
  const posts = rows.slice(0, FEED_PAGE_SIZE).map(({ likes, _count, ...p }) => ({
    ...p,
    liked: likes.length > 0,
    likeCount: _count.likes,
    commentCount: _count.comments,
  }));
  return { posts, nextCursor: rows.length > FEED_PAGE_SIZE ? posts[posts.length - 1].id : null };
}

export type FeedPage = Awaited<ReturnType<typeof getFeed>>;
export type FeedPost = FeedPage["posts"][number];

export const getComments = (postId: string) =>
  db.comment.findMany({
    where: { postId, author: { status: "APPROVED" }, post: { hidden: false } },
    orderBy: { createdAt: "asc" },
    take: 200,
    select: { id: true, content: true, createdAt: true, author: { select: personSelect } },
  });
export type FeedComment = Awaited<ReturnType<typeof getComments>>[number];
