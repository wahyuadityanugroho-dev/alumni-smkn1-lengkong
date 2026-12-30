import { apiMember, denied } from "@/lib/api-auth";
import { listConversations } from "@/lib/chat";
import { db } from "@/lib/db";

export async function GET() {
  const me = await apiMember();
  return me ? Response.json(await listConversations(db, me.id)) : denied();
}
