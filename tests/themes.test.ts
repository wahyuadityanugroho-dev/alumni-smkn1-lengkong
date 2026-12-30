import { expect, it } from "vitest";
import { THEMES } from "../src/lib/themes";

const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

it.each(Object.entries(THEMES))("tema %s terbaca (kontras teks minimal 4,5)", (_, { colors: c }) => {
  const pairs: [string, string][] = [
    [c.tinta, c.kartu], [c.tinta, c.lantai], [c.abu, c.kartu], [c.abu, c.lantai], [c.tautan, c.kartu], [c.tautan, c.lantai], [c.tautan, c["wear-soft"]],
    ["#ffffff", c.wear], ["#ffffff", c["wear-dark"]], ["#17222e", c.marka], [c.kartu, c.tinta], [c["kuning-tua"], c["marka-soft"]], [c.tinta, c["marka-soft"]],
    [c["hijau-tua"], c["hijau-soft"]], [c["merah-tua"], c["merah-soft"]], [c.merah, c.kartu], [c.kartu, c.hijau], [c.kartu, c.merah],
  ];
  for (const [a, b] of pairs) expect(ratio(a, b), `${a} pada ${b}`).toBeGreaterThanOrEqual(4.5);
});
