import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/barlow-condensed/600.css";
import "./globals.css";
import { ToastProvider } from "@/components/toast";
import { SCHOOL } from "@/lib/constants";
import { fileUrl } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { themeOf, themeStyle } from "@/lib/themes";

export async function generateMetadata(): Promise<Metadata> {
  const { logo } = await getSettings();
  return {
    title: { default: SCHOOL.appName, template: `%s | ${SCHOOL.appName}` },
    description: `Tempat alumni ${SCHOOL.name} saling terhubung, berbagi lowongan, dan bergotong royong.`,
    manifest: "/manifest.json",
    icons: { icon: logo ? fileUrl(logo) : "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
    appleWebApp: { capable: true, title: "Alumni SMKN 1", statusBarStyle: "default" },
    robots: { index: false },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const t = themeOf((await getSettings()).theme);
  return {
    themeColor: t.dark ? t.colors.kartu : t.colors.wear,
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    // Kolom tulis chat tetap terlihat saat keyboard HP terbuka.
    interactiveWidget: "resizes-content",
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { theme } = await getSettings();
  return (
    <html lang="id" style={themeStyle(theme)}>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
