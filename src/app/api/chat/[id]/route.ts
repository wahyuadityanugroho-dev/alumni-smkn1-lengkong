import { apiMember, denied } from "@/lib/api-auth";
import { getMembership, getMessages } from "@/lib/chat";
import { db } from "@/lib/db";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await apiMember();
  if (!me) return denied();
  const m = await getMembership(db, (await params).id, me.id);
  if (!m) return Response.json({ error: "Tidak ditemukan" }, { status: 404 });
  return Response.json(await getMessages(db, m, new URL(req.url).searchParams.get("before") ?? undefined));
}
