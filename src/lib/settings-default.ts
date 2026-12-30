export type SiteSettings = {
  theme: string;
  loginLayout: string;
  loginTitle: string;
  loginText: string | null;
  loginNotice: string | null;
  loginImage: string | null;
  logo: string | null;
};
export const DEFAULT_SETTINGS: SiteSettings = {
  theme: "bengkel",
  loginLayout: "badge",
  loginTitle: "Satu sekolah, banyak angkatan, tetap satu keluarga.",
  loginText: "Temukan teman seangkatan, bagikan lowongan, dan bantu sesama alumni.",
  loginNotice: null,
  loginImage: null,
  logo: null,
};
