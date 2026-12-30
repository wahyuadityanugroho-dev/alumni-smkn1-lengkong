/// <reference lib="webworker" />
import { NetworkOnly, Serwist, type PrecacheEntry, type SerwistGlobalConfig } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}
declare const self: ServiceWorkerGlobalScope;

/**
 * Hanya aset statis dan halaman offline yang disimpan. Halaman anggota sengaja tidak
 * di-cache agar data alumni tidak tertinggal di HP yang dipakai bersama setelah keluar.
 */
new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [{ matcher: ({ request }) => request.mode === "navigate", handler: new NetworkOnly() }],
  fallbacks: { entries: [{ url: "/offline", matcher: ({ request }) => request.destination === "document" }] },
}).addEventListeners();

type Payload = { title: string; body: string; href: string; tag?: string };

self.addEventListener("push", (event) => {
  const data = event.data?.json() as Payload | undefined;
  if (!data) return;
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: "window" });
    // Saat aplikasi sedang dilihat, pesan sudah muncul di layar. Safari mewajibkan notifikasi selalu ditampilkan.
    const mayStaySilent = /Chrome|Firefox/.test(self.navigator.userAgent);
    if (mayStaySilent && data.tag !== "uji" && tabs.some((t) => t.focused && t.visibilityState === "visible")) return;
    await self.registration.showNotification(data.title, {
      body: data.body,
      tag: data.tag,
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      lang: "id",
      data: { href: data.href },
      ...(data.tag && { renotify: true }),
    } as NotificationOptions);
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.href ?? "/", self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const [tab] = await self.clients.matchAll({ type: "window" });
    if (!tab) return void (await self.clients.openWindow(url.href));
    await tab.focus();
    // navigate() ditolak bila tab belum dikendalikan service worker ini.
    await tab.navigate(url.href).catch(() => self.clients.openWindow(url.href));
  })());
});
