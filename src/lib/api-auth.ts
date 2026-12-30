import "server-only";
import { getUser } from "./auth";
export async function apiMember() {
  const user = await getUser();
  return user?.status === "APPROVED" ? user : null;
}
export const denied = () => Response.json({ error: "Tidak diizinkan" }, { status: 401 });
