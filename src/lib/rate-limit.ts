/** Pembatas di memori. Cukup untuk satu proses Node di aaPanel; ganti ke Redis bila memakai mode cluster. */
const hits = new Map<string, number[]>();

export function rateLimited(key: string, max: number, windowMs: number, now = Date.now()) {
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > 3_600_000) hits.delete(k);
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}
export const clearLimit = (key: string) => hits.delete(key);
