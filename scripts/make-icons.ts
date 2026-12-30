/** Membuat ulang ikon aplikasi: npx tsx scripts/make-icons.ts */
import sharp from "sharp";

const art = (radius: number, inset: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${radius}" fill="#1d4f91"/>
<rect x="${inset}" y="${inset}" width="${512 - inset * 2}" height="${512 - inset * 2}" rx="${Math.max(radius - inset, 40)}" fill="none" stroke="#f7b917" stroke-width="9" stroke-dasharray="28 17"/>
<path d="M256 152 412 226 256 300 100 226Z" fill="#fff"/>
<path d="M168 278v62c0 24 40 44 88 44s88-20 88-44v-62l-88 42Z" fill="#fff"/>
<path d="M388 238v88" stroke="#f7b917" stroke-width="13" stroke-linecap="round"/><circle cx="388" cy="342" r="17" fill="#f7b917"/></svg>`;

const out = (svg: string, size: number, name: string) =>
  sharp(Buffer.from(svg), { density: 144 }).resize(size, size).png().toFile(`public/icons/${name}`);

async function main() {
  await out(art(96, 34), 192, "icon-192.png");
  await out(art(96, 34), 512, "icon-512.png");
  await out(art(0, 72), 512, "maskable-512.png");
  // Ikon kecil di bilah status Android: hanya bentuk putih transparan yang dipakai.
  await out(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="70 110 372 300"><path d="M256 152 412 226 256 300 100 226Z" fill="#fff"/><path d="M168 278v62c0 24 40 44 88 44s88-20 88-44v-62l-88 42Z" fill="#fff"/></svg>`, 96, "badge-96.png");
  await out(art(0, 34), 180, "apple-touch-icon.png");
}
main();
