import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { SESSION_DAYS, signSession, verifySession } from "./session-token";

const COOKIE = "alumni_session";

export async function createSession(user: { id: string; sessionVersion: number }) {
  (await cookies()).set(COOKIE, await signSession({ sub: user.id, ver: user.sessionVersion }), {
    httpOnly: true,
    sameSite: "lax",
    // Mengikuti APP_URL agar login tetap bisa diuji lewat http di jaringan lokal.
    secure: process.env.APP_URL?.startsWith("https://") ?? false,
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export const destroySession = async () => (await cookies()).delete(COOKIE);

/** Status akun selalu dibaca dari database, jadi pemblokiran berlaku seketika. */
export const getUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  const session = token ? await verifySession(token) : null;
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.sub },
    omit: { passwordHash: true },
    include: { major: true },
  });
  if (!user || user.sessionVersion !== session.ver || user.status === "SUSPENDED") return null;
  return user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getUser>>>;

/** Wajib dipanggil di setiap halaman dan server action anggota. */
export async function requireMember(): Promise<CurrentUser> {
  const user = await getUser();
  if (!user) redirect("/masuk");
  if (user.status !== "APPROVED") redirect("/menunggu");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireMember();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
