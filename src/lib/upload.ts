import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { FILE_PATTERN, uploadRoot } from "./files";

const WIDTH = { avatar: 400, post: 1280, event: 1280, campaign: 1280, proof: 1600, chat: 1280, site: 1920 } as const;
export type UploadKind = keyof typeof WIDTH;

export class UploadError extends Error {}

/**
 * Gambar selalu di-encode ulang ke WebP: ukuran kecil, data lokasi (EXIF) hilang,
 * dan berkas yang menyamar sebagai gambar tertolak.
 */
export async function saveImage(value: FormDataEntryValue | null, kind: UploadKind): Promise<string | null> {
  if (!(value instanceof File) || value.size === 0) return null;
  if (value.size > 8 * 1024 * 1024) throw new UploadError("Ukuran foto maksimal 8 MB");
  let output: Buffer;
  try {
    const image = sharp(Buffer.from(await value.arrayBuffer()), { limitInputPixels: 60_000_000 }).rotate();
    const w = WIDTH[kind];
    output = await (kind === "avatar"
      ? image.resize(w, w, { fit: "cover" })
      : image.resize({ width: w, height: 2000, fit: "inside", withoutEnlargement: true })
    )
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    throw new UploadError("Foto tidak bisa dibaca. Gunakan berkas JPG, PNG, atau WebP");
  }
  const name = `${kind}/${randomUUID()}.webp`;
  await mkdir(path.join(uploadRoot(), kind), { recursive: true });
  await writeFile(path.join(uploadRoot(), name), output);
  return name;
}

export async function removeImage(name: string | null | undefined) {
  if (name && FILE_PATTERN.test(name)) await unlink(path.join(uploadRoot(), name)).catch(() => {});
}
