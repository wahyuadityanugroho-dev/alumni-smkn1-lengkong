import { MessagesSquare } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { Feed } from "@/components/feed";
import { ProfileView } from "@/components/profile-view";
import { Empty } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import { getFeed } from "@/lib/feed";
import { toViewer } from "@/lib/viewer";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember();
  const { id } = await params;
  if (id === me.id) redirect("/profil");
  const user = await db.user.findFirst({ where: { id, status: "APPROVED" }, omit: { passwordHash: true }, include: { major: true } });
  if (!user) notFound();
  const feed = await getFeed(me.id, { authorId: id });
  return (
    <div className="max-w-2xl space-y-4">
      <ProfileView user={user} />
      <h2 className="px-4 font-bold sm:px-0">Postingan</h2>
      <Feed initial={feed} authorId={id} me={toViewer(me)} empty={<Empty icon={MessagesSquare} title={`${user.name} belum pernah memposting`} />} />
    </div>
  );
}
