/** Foto HP sering di atas 5 MB; diperkecil di perangkat agar hemat kuota dan cepat terkirim. */
export async function shrink(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 1_000_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    // WebP mempertahankan latar transparan pada logo; Safari lama otomatis menghasilkan PNG.
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.86));
    return blob && blob.size < file.size ? new File([blob], "foto", { type: blob.type }) : file;
  } catch {
    return file;
  }
}
