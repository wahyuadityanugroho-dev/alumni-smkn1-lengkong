import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { Feed } from "@/components/feed";
import { requireMember } from "@/lib/auth";
import { getFeed } from "@/lib/feed";
import { toViewer } from "@/lib/viewer";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember();
  const feed = await getFeed(me.id, { id: (await params).id });
  if (!feed.posts.length) notFound();
  return (
    <div className="max-w-2xl space-y-3">
      <BackLink href="/">Beranda</BackLink>
      <Feed initial={feed} me={toViewer(me)} expanded empty={<p className="panel p-5 text-abu">Postingan ini sudah dihapus.</p>} />
    </div>
  );
}
