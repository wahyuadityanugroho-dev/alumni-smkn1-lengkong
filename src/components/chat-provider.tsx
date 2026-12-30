"use client";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ChatEvent, ChatSummary } from "@/lib/chat-types";
import { useToast } from "./toast";

type Listener = (e: ChatEvent | { type: "reconnected" }) => void;
type Value = { notices: number; list: ChatSummary[]; refresh: () => Promise<void>; listen: (l: Listener) => () => void };
const Ctx = createContext<Value>({ notices: 0, list: [], refresh: async () => {}, listen: () => () => {} });

export const useChats = () => useContext(Ctx);
export const useUnread = () => useContext(Ctx).list.reduce((n, c) => n + c.unread, 0);
export const useNotices = () => useContext(Ctx).notices;
export function useChatEvents(l: Listener) {
  const { listen } = useChats();
  const ref = useRef(l);
  useEffect(() => { ref.current = l; });
  useEffect(() => listen((e) => ref.current(e)), [listen]);
}

/** Satu koneksi langsung untuk seluruh aplikasi: daftar chat, jumlah belum dibaca, dan layar percakapan. */
export function ChatProvider({ me, initial, initialNotices, children }: { me: string; initial: ChatSummary[]; initialNotices: number; children: React.ReactNode }) {
  const [list, setList] = useState(initial);
  const [notices, setNotices] = useState(initialNotices);
  const listeners = useRef(new Set<Listener>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toast = useToast();
  const path = usePathname();
  const pathRef = useRef(path);
  useEffect(() => { pathRef.current = path; }, [path]);

  const refresh = useCallback(async () => {
    const r = await fetch("/api/chat", { cache: "no-store" }).catch(() => null);
    if (r?.ok) setList(await r.json());
  }, []);
  const soon = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(refresh, 250);
  }, [refresh]);
  const listen = useCallback((l: Listener) => {
    listeners.current.add(l);
    return () => { listeners.current.delete(l); };
  }, []);

  useEffect(() => {
    let source: EventSource | undefined;
    let retry: ReturnType<typeof setTimeout>;
    let opened = false;
    const connect = () => {
      source = new EventSource("/api/chat/stream");
      source.onopen = () => {
        // Pesan yang masuk selama koneksi terputus diambil ulang.
        if (opened) { listeners.current.forEach((l) => l({ type: "reconnected" })); refresh(); }
        opened = true;
      };
      source.onmessage = (m) => {
        const e = JSON.parse(m.data) as ChatEvent;
        listeners.current.forEach((l) => l(e));
        if (e.type === "typing") return;
        if (e.type === "notifications-read") return setNotices(0);
        if (e.type === "notification") {
          setNotices((n) => n + 1);
          if (e.toast) toast({ text: e.text });
          return;
        }
        soon();
        if (e.type === "message" && e.message.sender.id !== me && !e.message.isSystem && !pathRef.current.startsWith("/chat"))
          toast({ text: `${e.message.sender.name}${e.title ? ` di ${e.title}` : ""}: ${(e.message.content || "mengirim foto").slice(0, 80)}` });
      };
      source.onerror = () => {
        // Browser menyambung ulang sendiri, kecuali server menolak (misalnya saat sedang dimulai ulang).
        if (source?.readyState === EventSource.CLOSED) retry = setTimeout(connect, 10_000);
      };
    };
    connect();
    return () => { clearTimeout(retry); source?.close(); };
  }, [me, refresh, soon, toast]);

  return <Ctx value={{ notices, list, refresh, listen }}>{children}</Ctx>;
}
