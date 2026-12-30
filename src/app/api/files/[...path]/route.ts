import { readFile } from "node:fs/promises";
import path from "node:path";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { FILE_PATTERN, uploadRoot } from "@/lib/files";

/** Berkas disimpan di luar /public: hanya anggota yang bisa melihat, dan langsung tersedia tanpa build ulang. */
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const name = (await params).path.join("/");
  // Logo dan foto halaman masuk memang harus terlihat sebelum login.
  const isPublic = name.startsWith("site/");
  const user = isPublic ? null : await getUser();
  if (!isPublic && user?.status !== "APPROVED") return new Response("Tidak diizinkan", { status: 401 });
  if (!FILE_PATTERN.test(name)) return new Response("Tidak ditemukan", { status: 404 });
  const isProof = name.startsWith("proof/");
  if (isProof && user && user.role !== "ADMIN") {
    const own = await db.donation.count({ where: { proof: name, userId: user.id } });
    if (!own) return new Response("Tidak ditemukan", { status: 404 });
  }
  // Foto chat hanya untuk anggota percakapannya, termasuk admin aplikasi pun tidak bisa membukanya.
  if (name.startsWith("chat/") && user) {
    const allowed = await db.message.count({ where: { image: name, conversation: { members: { some: { userId: user.id } } } } });
    if (!allowed) return new Response("Tidak ditemukan", { status: 404 });
  }
  try {
    const file = await readFile(path.join(uploadRoot(), name));
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": isProof ? "private, no-store" : `${isPublic ? "public" : "private"}, max-age=604800, immutable`,
      },
    });
  } catch {
    return new Response("Tidak ditemukan", { status: 404 });
  }
}
