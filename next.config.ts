import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  // Bawaan Serwist memuat ulang halaman saat koneksi pulih, sehingga tulisan yang belum terkirim hilang.
  reloadOnOnline: false,
  // Berganti setiap build supaya halaman offline ikut diperbarui.
  additionalPrecacheEntries: [{ url: "/offline", revision: Date.now().toString() }],
});

const appHost = process.env.APP_URL ? new URL(process.env.APP_URL).host : undefined;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["sharp", "bcryptjs", "web-push"],
  experimental: {
    serverActions: {
      bodySizeLimit: "9mb",
      // Reverse proxy aaPanel kadang meneruskan Host yang berbeda dari domain publik.
      allowedOrigins: appHost ? [appHost] : undefined,
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};

export default withSerwist(nextConfig);
