"use client";
import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void> };
const KEY = "tutup-ajakan-pasang";

/** Android/desktop memakai dialog bawaan browser; iPhone hanya bisa lewat menu Bagikan. */
export function InstallPrompt() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    if (localStorage.getItem(KEY) || matchMedia("(display-mode: standalone)").matches) return;
    if (/iphone|ipad/i.test(navigator.userAgent) && !("standalone" in navigator && navigator.standalone)) setIos(true);
    const on = (e: Event) => { e.preventDefault(); setEvent(e as InstallEvent); };
    addEventListener("beforeinstallprompt", on);
    return () => removeEventListener("beforeinstallprompt", on);
  }, []);
  if (!event && !ios) return null;
  const close = () => { localStorage.setItem(KEY, "1"); setEvent(null); setIos(false); };
  return (
    <div className="panel flex items-center gap-3 p-4">
      <Download className="size-6 shrink-0 text-tautan" aria-hidden />
      <p className="flex-1 text-sm">{ios ? "Pasang di iPhone: ketuk Bagikan, lalu pilih Tambah ke Layar Utama." : "Pasang aplikasi di layar utama agar lebih cepat dibuka."}</p>
      {event && <button className="btn btn-primary" onClick={async () => { await event.prompt(); close(); }}>Pasang</button>}
      <button className="icon-btn" aria-label="Tutup ajakan memasang" onClick={close}><X className="size-5" /></button>
    </div>
  );
}
