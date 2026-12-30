"use client";
import { MessageCirclePlus, Search, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useChats } from "./chat-provider";
import { GroupAvatar } from "./group-avatar";
import { Avatar } from "./ui";

const when = (iso: string) => {
  const d = new Date(iso), now = new Date();
  const day = (x: Date) => x.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" });
  if (day(d) === day(now)) return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
  if (day(d) === day(new Date(now.getTime() - 86_400_000))) return "Kemarin";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
};

export function ChatList() {
  const { list } = useChats();
  const path = usePathname();
  const [q, setQ] = useState("");
  const shown = list.filter((c) => c.title.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="panel flex h-full flex-col overflow-hidden">
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold tracking-tight">Chat</h1>
          <div className="flex">
            <Link href="/chat/grup" className="icon-btn" aria-label="Buat grup"><UsersRound className="size-5" /></Link>
            <Link href="/chat/baru" className="icon-btn" aria-label="Chat baru"><MessageCirclePlus className="size-5" /></Link>
          </div>
        </div>
        {list.length > 5 && (
          <div className="relative">
            <Search className="absolute left-3.5 top-3.5 size-5 text-abu" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" aria-label="Cari chat" placeholder="Cari chat" className="input !border-transparent !bg-lantai pl-11" />
          </div>
        )}
      </div>
      {list.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-14 text-center">
          <p className="max-w-xs text-abu">Belum ada percakapan. Sapa teman lama atau kumpulkan satu angkatan dalam grup.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/chat/baru" className="btn btn-primary">Mulai chat</Link>
            <Link href="/chat/grup" className="btn btn-quiet">Buat grup</Link>
          </div>
        </div>
      ) : (
        <ul className="flex-1 overflow-y-auto pb-2">
          {shown.map((c) => {
            const on = path.startsWith(`/chat/${c.id}`);
            return (
              <li key={c.id}>
                <Link href={`/chat/${c.id}`} aria-current={on ? "page" : undefined} className={`mx-2 flex items-center gap-3 rounded-xl p-2.5 ${on ? "bg-wear-soft" : "row-link"}`}>
                  {c.person ? <Avatar name={c.title} photo={c.photo} year={c.person.graduationYear} size={50} /> : <GroupAvatar photo={c.photo} size={50} />}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-bold">{c.title}</span>
                      <span className={`shrink-0 text-xs ${c.unread ? "font-bold text-tautan" : "text-abu"}`} suppressHydrationWarning>{when(c.lastAt)}</span>
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-2">
                      <span className={`truncate text-sm ${c.unread ? "font-semibold" : "text-abu"}`}>{c.preview || "Belum ada pesan"}</span>
                      {c.unread > 0 && <span className="badge-count animate-pop" aria-label={`${c.unread} belum dibaca`}>{c.unread}</span>}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
          {!shown.length && <li className="px-4 py-8 text-center text-sm text-abu">Tidak ada chat bernama itu.</li>}
        </ul>
      )}
    </div>
  );
}
