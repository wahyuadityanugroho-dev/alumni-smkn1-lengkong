/** Satu-satunya sumber warna tema. Kontras tiap tema dijaga oleh tests/themes.test.ts. */
const TERANG = {
  kartu: "#ffffff", tinta: "#17222e", abu: "#566473",
  hijau: "#1a7151", "hijau-soft": "#dff1e9", "hijau-tua": "#125039",
  merah: "#b93129", "merah-soft": "#fbe7e5", "merah-tua": "#8e211a", "kuning-tua": "#6b4c00",
};
type Color = keyof typeof TERANG | "wear" | "wear-dark" | "wear-soft" | "tautan" | "marka" | "marka-soft" | "lantai" | "garis";
type Theme = { label: string; about: string; dark?: boolean; colors: Record<Color, string> };

export const THEMES = {
  bengkel: {
    label: "Biru Bengkel", about: "Biru wearpack dan kuning marka",
    colors: { ...TERANG, wear: "#1d4f91", "wear-dark": "#143a6d", "wear-soft": "#e6edf7", tautan: "#1d4f91", marka: "#f7b917", "marka-soft": "#fef4d6", lantai: "#eff2f6", garis: "#dce2e9" },
  },
  wilis: {
    label: "Hijau Wilis", about: "Sejuk seperti lereng gunung",
    colors: { ...TERANG, wear: "#1c6549", "wear-dark": "#124534", "wear-soft": "#e2f0e9", tautan: "#1c6549", marka: "#f3c04b", "marka-soft": "#fdf3da", lantai: "#eef3f0", garis: "#d8e2dc" },
  },
  marun: {
    label: "Merah Marun", about: "Hangat dan resmi",
    colors: { ...TERANG, wear: "#8a2435", "wear-dark": "#5f1623", "wear-soft": "#f8e7ea", tautan: "#8a2435", marka: "#f0b35a", "marka-soft": "#fcf0de", lantai: "#f5f1f2", garis: "#e6dcde" },
  },
  senja: {
    label: "Ungu Senja", about: "Ungu dengan jingga matahari terbenam",
    colors: { ...TERANG, wear: "#5a3a96", "wear-dark": "#3b2468", "wear-soft": "#ede7f8", tautan: "#5a3a96", marka: "#ffa873", "marka-soft": "#ffeee3", lantai: "#f2f0f7", garis: "#dfdaea" },
  },
  toska: {
    label: "Toska Bengawan", about: "Hijau kebiruan yang tenang",
    colors: { ...TERANG, wear: "#0e6270", "wear-dark": "#08434e", "wear-soft": "#def0f2", tautan: "#0e6270", marka: "#ffc95c", "marka-soft": "#fff4dc", lantai: "#edf3f4", garis: "#d6e1e3" },
  },
  malam: {
    label: "Malam", about: "Gelap, nyaman di mata saat malam", dark: true,
    colors: {
      kartu: "#1b2430", tinta: "#e9eef4", abu: "#a3b1c0",
      hijau: "#74d3a8", "hijau-soft": "#173a2d", "hijau-tua": "#a6e8ca",
      merah: "#f49a92", "merah-soft": "#442321", "merah-tua": "#fbc4bf", "kuning-tua": "#fbdc8b",
      wear: "#2f68b3", "wear-dark": "#16355f", "wear-soft": "#223450", tautan: "#94bff2",
      marka: "#f7b917", "marka-soft": "#3b3115", lantai: "#111820", garis: "#303c4a",
    },
  },
} satisfies Record<string, Theme>;

export type ThemeKey = keyof typeof THEMES;
export const themeOf = (key: string): Theme & { key: ThemeKey } => {
  const k = (Object.hasOwn(THEMES, key) ? key : "bengkel") as ThemeKey;
  return { key: k, ...(THEMES[k] as Theme) };
};
export const themeStyle = (key: string): Record<string, string> => {
  const t = themeOf(key);
  return { colorScheme: t.dark ? "dark" : "light", ...Object.fromEntries(Object.entries(t.colors).map(([k, v]) => [`--color-${k}`, v])) };
};

export const LOGIN_LAYOUTS = {
  badge: { label: "Dinding badge", about: "Badge semua angkatan" },
  foto: { label: "Foto sekolah", about: "Foto Anda memenuhi latar" },
  polos: { label: "Sederhana", about: "Formulir di tengah" },
} as const;
export type LoginLayout = keyof typeof LOGIN_LAYOUTS;
