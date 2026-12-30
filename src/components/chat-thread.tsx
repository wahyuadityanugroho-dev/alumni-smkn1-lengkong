"use client";
import { ArrowLeft, Bell, BellOff, Check, CheckCheck, Clock3, ImagePlus, Info, LoaderCircle, RotateCcw, SendHorizontal, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { deleteMessage, markRead, sendMessage } from "@/actions/chat";
import { setMuted } from "@/actions/notifications";
import type { ChatMessage } from "@/lib/chat-types";
import { shrink } from "@/lib/client-image";
import { fileUrl } from "@/lib/format";
import { ActionButton } from "./action-button";
import { useChatEvents } from "./chat-provider";
import { GroupAvatar } from "./group-avatar";
import { Photo } from "./photo";
import { Avatar, Patch, type Person } from "./ui";

type Local = ChatMessage & { state?: "sending" | "failed"; file?: File; localUrl?: string };
type Props = {
  id: string; me: Person; title: string; photo: string | null; isGroup: boolean; other: Person | null; memberCount: number;
  initial: { messages: ChatMessage[]; more: boolean }; otherReadAt: string | null; muted: boolean; closed?: string;
};
const WIB = { timeZone: "Asia/Jakarta" } as const;
const clock = (iso: string) => new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", ...WIB });
const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", WIB);
const dayLabel = (iso: string) => {
  const k = dayKey(iso);
  if (k === dayKey(new Date().toISOString())) return "Hari ini";
  if (k === dayKey(new Date(Date.now() - 86_400_000).toISOString())) return "Kemarin";
  return new Date(iso).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", ...WIB });
};

function Linked({ text }: { text: string }) {
  return text.split(/(https?:\/\/[^\s<>"]+)/g).map((part, i) =>
    i % 2 ? <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">{part}</a> : part,
  );
}

export function ChatThread({ id, me, title, photo, isGroup, other, memberCount, initial, otherReadAt, muted, closed }: Props) {
  const [items, setItems] = useState<Local[]>(initial.messages);
  const [more, setMore] = useState(initial.more);
  const [loading, setLoading] = useState(false);
  const [readAt, setReadAt] = useState(otherReadAt);
  const [typing, setTyping] = useState<string | null>(null);
  const [kicked, setKicked] = useState(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const scroller = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const merge = useCallback((incoming: ChatMessage[]) => setItems((old) => {
    const map = new Map<string, Local>();
    const nonces = new Set(incoming.map((m) => m.nonce).filter(Boolean));
    for (const m of old) if (!(m.state && nonces.has(m.nonce))) map.set(m.id, m);
    for (const m of incoming) map.set(m.id, { ...map.get(m.id), ...m });
    return [...map.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }), []);

  // Pesan hanya ditandai terbaca bila layarnya benar-benar terlihat.
  const seen = useCallback(() => { if (document.visibilityState === "visible") markRead(id).catch(() => {}); }, [id]);
  useEffect(() => {
    seen();
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [seen]);

  const fetchPage = useCallback(async (before?: string) => {
    const r = await fetch(`/api/chat/${id}${before ? `?before=${before}` : ""}`, { cache: "no-store" });
    if (r.status === 404) { setKicked(true); return null; }
    return r.ok ? ((await r.json()) as Props["initial"]) : null;
  }, [id]);

  useChatEvents(async (e) => {
    if (e.type === "notification" || e.type === "notifications-read") return;
    if (e.type === "reconnected") {
      const page = await fetchPage().catch(() => null);
      if (page) { merge(page.messages); seen(); }
    } else if (e.type === "message") {
      if (e.message.conversationId !== id) return;
      merge([e.message]);
      if (e.message.sender.id !== me.id) { setTyping(null); seen(); }
      if (e.message.isSystem) router.refresh();
    } else if (e.conversationId !== id) return;
    else if (e.type === "deleted") setItems((x) => x.map((m) => (m.id === e.messageId ? { ...m, deleted: true, content: "", image: null } : m)));
    else if (e.type === "read" && e.userId !== me.id) setReadAt(e.at);
    else if (e.type === "typing") {
      setTyping(e.name);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTyping(null), 4000);
    } else if (e.type === "changed") {
      if (await fetchPage().catch(() => null)) router.refresh();
    }
  });

  const older = async () => {
    const first = items.find((m) => !m.state);
    if (!first || loading) return;
    setLoading(true);
    const page = await fetchPage(first.id).catch(() => null);
    if (page) { merge(page.messages); setMore(page.more); }
    setLoading(false);
  };

  const send = async (content: string, file?: File, retry?: Local) => {
    const nonce = retry?.nonce ?? crypto.randomUUID();
    const temp: Local = retry
      ? { ...retry, state: "sending" }
      : { id: `lokal-${nonce}`, nonce, conversationId: id, sender: me, content, image: null, isSystem: false, deleted: false, createdAt: new Date().toISOString(), state: "sending", file, localUrl: file && URL.createObjectURL(file) };
    setItems((x) => [...x.filter((m) => m.id !== temp.id), temp]);
    scroller.current?.scrollTo({ top: 0 });
    const form = new FormData();
    form.set("content", content);
    if (file) form.set("photo", file);
    const r = await sendMessage(id, nonce, form).catch(() => ({ error: "Gagal terkirim. Periksa koneksi internet.", message: undefined }));
    if (r.message) merge([r.message]);
    else setItems((x) => x.map((m) => (m.id === temp.id ? { ...m, state: "failed" } : m)));
    return r.error;
  };

  const head = (
    <>
      {other ? <Avatar name={title} photo={photo} year={other.graduationYear} size={42} /> : <GroupAvatar photo={photo} size={42} />}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2"><span className="truncate font-bold">{title}</span>{other && <Patch code={other.major.code} year={other.graduationYear} className="!text-xs" />}</span>
        <span className={`block truncate text-xs ${typing ? "font-semibold text-tautan" : "text-abu"}`} aria-live="polite">
          {typing ? `${isGroup ? typing : "Sedang"} ${isGroup ? "sedang " : ""}mengetik` : isGroup ? `${memberCount} anggota` : other?.jobTitle || `Lulusan ${other?.graduationYear}`}
        </span>
      </span>
    </>
  );

  return (
    <section aria-label={`Percakapan dengan ${title}`} className="fixed inset-0 z-50 flex h-dvh flex-col bg-lantai lg:static lg:z-auto lg:h-full lg:overflow-hidden lg:rounded-2xl">
      <header className="flex items-center gap-1 bg-kartu px-2 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] shadow-[0_1px_0_var(--color-garis)] lg:px-4">
        <Link href="/chat" className="icon-btn lg:hidden" aria-label="Kembali ke daftar chat"><ArrowLeft className="size-6" /></Link>
        <Link href={isGroup ? `/chat/${id}/info` : `/direktori/${other?.id}`} className="flex min-w-0 flex-1 items-center gap-3">{head}</Link>
        <ActionButton key={String(muted)} action={() => setMuted(id, !muted)} className="icon-btn">{muted ? <BellOff className="size-5" aria-label="Bunyikan notifikasi chat ini" /> : <Bell className="size-5" aria-label="Bisukan chat ini" />}</ActionButton>
        {isGroup && <Link href={`/chat/${id}/info`} className="icon-btn" aria-label="Info grup"><Info className="size-5" /></Link>}
      </header>

      {/* column-reverse membuat layar menempel di pesan terbaru, dan posisi tidak melompat saat pesan lama dimuat */}
      <div ref={scroller} className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain">
        <div role="log" aria-label="Pesan" className="mx-auto w-full max-w-3xl px-3 py-4">
          {more && <div className="mb-4 text-center"><button className="btn btn-quiet" disabled={loading} onClick={older}>{loading && <LoaderCircle className="size-4 animate-spin" />}Muat pesan sebelumnya</button></div>}
          {!items.length && <p className="py-16 text-center text-abu">Mulai percakapan dengan menyapa {title}.</p>}
          {items.map((m, i) => {
            const prev = items[i - 1];
            const newDay = !prev || dayKey(prev.createdAt) !== dayKey(m.createdAt);
            const lead = newDay || prev.isSystem || prev.sender.id !== m.sender.id;
            return (
              <div key={m.nonce ?? m.id}>
                {newDay && <p className="my-4 text-center text-xs font-semibold text-abu" suppressHydrationWarning>{dayLabel(m.createdAt)}</p>}
                {m.isSystem ? <p className="my-3 text-center text-xs text-abu">{m.content}</p>
                  : <Bubble m={m} mine={m.sender.id === me.id} lead={lead} group={isGroup} read={!isGroup && Boolean(readAt && readAt >= m.createdAt)} onRetry={() => send(m.content, m.file, m)} />}
              </div>
            );
          })}
          {typing && <div className="mt-2 flex w-fit animate-muncul gap-1 rounded-2xl rounded-bl-md bg-kartu px-4 py-3.5" aria-hidden>{[0, 1, 2].map((n) => <span key={n} className="size-2 animate-ketik rounded-full bg-abu" style={{ animationDelay: `${n * 0.15}s` }} />)}</div>}
        </div>
      </div>

      {closed || kicked ? <p className="bg-kartu p-4 text-center text-sm text-abu">{kicked ? "Anda bukan anggota grup ini lagi." : closed}</p> : <ChatComposer id={id} onSend={send} />}
    </section>
  );
}

function Bubble({ m, mine, lead, group, read, onRetry }: { m: Local; mine: boolean; lead: boolean; group: boolean; read: boolean; onRetry: () => void }) {
  const src = m.localUrl ?? (m.image ? fileUrl(m.image) : null);
  return (
    <div className={`group flex items-end gap-2 ${lead ? "mt-3" : "mt-1"} ${mine ? "justify-end" : ""}`}>
      {group && !mine && <span className="w-8 shrink-0 self-start">{lead && <Link href={`/direktori/${m.sender.id}`} aria-label={`Profil ${m.sender.name}`}><Avatar name={m.sender.name} photo={m.sender.photo} year={m.sender.graduationYear} size={32} /></Link>}</span>}
      {mine && !m.state && !m.deleted && (
        <ActionButton action={() => deleteMessage(m.id)} className="flex size-9 shrink-0 items-center justify-center rounded-full text-abu opacity-60 hover:bg-kartu hover:opacity-100 focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100" confirm={{ title: "Hapus pesan ini?", body: "Pesan akan hilang untuk semua orang di chat ini.", button: "Hapus" }}>
          <Trash2 className="size-4" aria-label="Hapus pesan" />
        </ActionButton>
      )}
      <div className={`max-w-[80%] animate-muncul rounded-2xl px-3.5 py-2 ${mine ? "bg-wear text-white" : "bg-kartu"} ${lead ? (mine ? "rounded-tr-md" : "rounded-tl-md") : ""}`}>
        {group && !mine && lead && <p className="mb-1 flex flex-wrap items-center gap-1.5 text-sm font-bold">{m.sender.name}<Patch code={m.sender.major.code} year={m.sender.graduationYear} className="!text-[11px]" /></p>}
        {m.deleted ? <p className="text-sm italic opacity-80">Pesan dihapus</p> : (
          <>
            {src && <div className="-mx-2 my-1 overflow-hidden rounded-xl"><Photo src={src} alt={`Foto dari ${m.sender.name}`} className="max-h-80 w-full object-cover" /></div>}
            {m.content && <p className="whitespace-pre-line leading-relaxed [overflow-wrap:anywhere]"><Linked text={m.content} /></p>}
          </>
        )}
        <p className={`mt-0.5 flex items-center justify-end gap-1 text-[11px] ${mine ? "text-white/85" : "text-abu"}`}>
          {m.state === "failed" ? <button onClick={onRetry} className="flex min-h-8 items-center gap-1 font-bold underline"><RotateCcw className="size-3.5" />Gagal, kirim ulang</button> : <span suppressHydrationWarning>{clock(m.createdAt)}</span>}
          {mine && m.state === "sending" && <Clock3 className="size-3.5" aria-label="Mengirim" />}
          {mine && !m.state && !m.deleted && (group || !read ? <Check className="size-4" aria-label="Terkirim" /> : <CheckCheck className="size-4 text-marka" aria-label="Dibaca" />)}
        </p>
      </div>
    </div>
  );
}

function ChatComposer({ id, onSend }: { id: string; onSend: (text: string, file?: File) => Promise<string | undefined> }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<{ file: File; url: string } | null>(null);
  const [error, setError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const lastTyping = useRef(0);
  const ready = Boolean(text.trim() || file);

  const submit = async () => {
    if (!ready) return;
    const body = text.trim(), photo = file?.file;
    setText(""); setFile(null); setError(undefined);
    if (input.current) input.current.value = "";
    area.current?.focus();
    setError(await onSend(body, photo));
  };
  const typing = () => {
    if (Date.now() - lastTyping.current < 2500) return;
    lastTyping.current = Date.now();
    fetch("/api/chat/typing", { method: "POST", body: JSON.stringify({ id }) }).catch(() => {});
  };

  return (
    <form className="bg-kartu px-2 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <div className="mx-auto max-w-3xl">
        {error && <p role="alert" className="px-3 pb-2 text-sm font-semibold text-merah">{error}</p>}
        {file && (
          <div className="relative mb-2 ml-2 w-fit animate-muncul">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={file.url} alt="Foto yang akan dikirim" className="max-h-32 rounded-xl" />
            <button type="button" aria-label="Batalkan foto" onClick={() => { setFile(null); if (input.current) input.current.value = ""; }} className="absolute -right-3 -top-3 flex size-9 items-center justify-center rounded-full bg-tinta text-kartu"><X className="size-4" /></button>
          </div>
        )}
        <div className="flex items-end gap-1">
          <input ref={input} type="file" accept="image/*" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) { const small = await shrink(f); setFile({ file: small, url: URL.createObjectURL(small) }); }
          }} />
          <button type="button" className="icon-btn" aria-label="Kirim foto" onClick={() => input.current?.click()}><ImagePlus className="size-6" /></button>
          <textarea
            ref={area}
            value={text}
            rows={1}
            maxLength={4000}
            aria-label="Tulis pesan"
            placeholder="Tulis pesan"
            className="input field-sizing-content max-h-36 !min-h-11 flex-1 resize-none !rounded-3xl !border-transparent !bg-lantai !py-2.5"
            onChange={(e) => { setText(e.target.value); typing(); }}
            onKeyDown={(e) => {
              // Di HP, Enter membuat baris baru; di komputer, Enter mengirim.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); submit(); }
            }}
          />
          <button className={`icon-btn !bg-wear !text-white transition-[opacity,transform] ${ready ? "" : "scale-90 opacity-50"}`} disabled={!ready} aria-label="Kirim pesan"><SendHorizontal className="size-5" /></button>
        </div>
      </div>
    </form>
  );
}
