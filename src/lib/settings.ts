import "server-only";
import { cache } from "react";
import { db } from "./db";
import { DEFAULT_SETTINGS, type SiteSettings } from "./settings-default";

/** Bila database belum siap (misalnya saat build), tampilan bawaan dipakai agar halaman tetap terbuka. */
export const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    return (await db.siteSetting.findUnique({ where: { id: 1 }, omit: { id: true, updatedAt: true } })) ?? DEFAULT_SETTINGS;
  } catch (e) {
    console.error("Pengaturan tampilan gagal dibaca:", e instanceof Error ? e.message.split("\n").at(-1) : e);
    return DEFAULT_SETTINGS;
  }
});
