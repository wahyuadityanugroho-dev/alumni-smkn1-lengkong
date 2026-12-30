"use client";
import { BellRing, LoaderCircle, LogOut, X } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { logout } from "@/actions/auth";
import { testPush } from "@/actions/notifications";
import { disablePush, enablePush, pushState, syncPush, type PushState } from "@/lib/push-client";
import { ActionButton } from "./action-button";
import { useToast } from "./toast";

/** Menyegarkan langganan HP ini setiap aplikasi dibuka. */
export function PushSync() {
  useEffect(() => { syncPush().catch(() => {}); }, []);
  return null;
}

function usePush() {
  const [state, setState] = useState<PushState>("memuat");
  const [busy, start] = useTransition();
  const toast = useToast();
  useEffect(() => { pushState().then(setState, () => setState("tidak-didukung")); }, []);
  const toggle = () => start(async () => {
    try {
      if (state === "aktif") { await disablePush(); toast({ text: "Notifikasi di perangkat ini dimatikan" }); }
      else if (await enablePush()) toast({ text: "Notifikasi di perangkat ini aktif" });
    } catch (e) {
      const text = e instanceof Error && /Muat ulang|didukung/.test(e.message) ? e.message : "Notifikasi gagal diaktifkan. Periksa koneksi internet lalu coba lagi.";
      toast({ text, bad: true });
    }
    setState(await pushState().catch(() => "tidak-didukung" as const));
  });
  return { state, busy, toggle };
}

const HELP: Partial<Record<PushState, string>> = {
  "tidak-didukung": "Browser ini tidak mendukung notifikasi. Coba Chrome, Edge, Firefox, atau pasang aplikasinya di layar utama.",
  "pasang-dulu": "Di iPhone, pasang aplikasi dulu: ketuk Bagikan, pilih Tambah ke Layar Utama, lalu buka dari ikon barunya.",
  ditolak: "Notifikasi diblokir untuk situs ini. Izinkan lewat pengaturan situs di browser, lalu muat ulang halaman.",
  mati: "Dapatkan pesan baru dan kabar penting walau aplikasi sedang ditutup.",
  aktif: "Pesan baru dan kabar penting muncul walau aplikasi sedang ditutup.",
};

export function PushSettings() {
  const { state, busy, toggle } = usePush();
  const on = state === "aktif";
  const can = on || state === "mati";
  return (
    <section className="panel space-y-3 p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 id="push-judul" className="font-bold">Notifikasi di perangkat ini</h2>
        <button type="button" role="switch" aria-checked={on} aria-labelledby="push-judul" disabled={!can || busy} onClick={toggle} className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-50 ${on ? "bg-wear" : "bg-abu"}`}>
          <span className={`absolute left-1 top-1 flex size-6 items-center justify-center rounded-full bg-white transition-transform duration-200 ease-pegas ${on ? "translate-x-6" : ""}`}>{(busy || state === "memuat") && <LoaderCircle className="size-4 animate-spin text-[#566473]" />}</span>
        </button>
      </div>
      <p className="text-sm text-abu">{HELP[state] ?? "Memeriksa perangkat"}</p>
      {on && <ActionButton action={testPush}>Kirim notifikasi percobaan</ActionButton>}
    </section>
  );
}

const HIDE = "tutup-ajakan-notifikasi";
export function PushPrompt() {
  const { state, busy, toggle } = usePush();
  const [hidden, setHidden] = useState(true);
  useEffect(() => setHidden(Boolean(localStorage.getItem(HIDE))), []);
  if (hidden || state !== "mati") return null;
  const close = () => { localStorage.setItem(HIDE, "1"); setHidden(true); };
  return (
    <div className="panel flex animate-muncul items-center gap-3 p-4">
      <BellRing className="size-6 shrink-0 text-tautan" aria-hidden />
      <p className="flex-1 text-sm">Aktifkan notifikasi agar pesan teman tidak terlewat.</p>
      <button className="btn btn-primary" disabled={busy} onClick={toggle}>Aktifkan</button>
      <button className="icon-btn -ml-2" aria-label="Tutup ajakan notifikasi" onClick={close}><X className="size-5" /></button>
    </div>
  );
}

/** Langganan dilepas lebih dulu supaya pesan tidak muncul di HP yang sudah keluar akun. */
export function LogoutButton() {
  const [busy, start] = useTransition();
  return (
    <button className="btn btn-quiet" disabled={busy} onClick={() => start(async () => {
      await Promise.race([disablePush(false).catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
      await logout();
    })}>
      {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <LogOut className="size-4" aria-hidden />}Keluar
    </button>
  );
}
