import { apiMember, denied } from "@/lib/api-auth";
import { publish } from "@/lib/bus";
import { db } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const me = await apiMember();
  if (!me) return denied();
  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  const ok = new Response(null, { status: 204 });
  if (typeof id !== "string" || rateLimited(`ketik:${me.id}`, 40, 60_000)) return ok;
  const members = await db.conversationMember.findMany({ where: { conversationId: id }, select: { userId: true } });
  if (members.some((m) => m.userId === me.id))
    publish(members.map((m) => m.userId).filter((u) => u !== me.id), { type: "typing", conversationId: id, userId: me.id, name: me.name.split(" ")[0] });
  return ok;
}
