import { SignJWT, jwtVerify } from "jose";

export const SESSION_DAYS = 30;
export type SessionPayload = { sub: string; ver: number };

function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET belum diisi atau kurang dari 32 karakter");
  return new TextEncoder().encode(secret);
}

export const signSession = (p: SessionPayload) =>
  new SignJWT({ ver: p.ver })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(p.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key());

export async function verifySession(token: string): Promise<SessionPayload | null> {
  const k = key();
  try {
    const { payload } = await jwtVerify(token, k, { algorithms: ["HS256"] });
    if (!payload.sub || typeof payload.ver !== "number") return null;
    return { sub: payload.sub, ver: payload.ver };
  } catch {
    return null;
  }
}
