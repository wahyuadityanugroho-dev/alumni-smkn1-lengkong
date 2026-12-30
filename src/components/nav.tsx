"use client";
import { Bell, BriefcaseBusiness, CalendarHeart, House, MessageCircle, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useNotices, useUnread } from "./chat-provider";

const ITEMS = [
  { href: "/", label: "Beranda", icon: House },
  { href: "/direktori", label: "Direktori", icon: UsersRound },
  { href: "/lowongan", label: "Lowongan", icon: BriefcaseBusiness },
  { href: "/kegiatan", label: "Event/Donasi", icon: CalendarHeart },
  { href: "/profil", label: "Profil", icon: UserRound },
];
const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

export function BottomNav() {
  const path = usePathname();
  const index = ITEMS.findIndex((i) => isActive(path, i.href));
  return (
    <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-40 bg-kartu/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_var(--color-garis)] backdrop-blur lg:hidden">
      <ul className="relative mx-auto grid max-w-xl grid-cols-5">
        {/* Satu penanda yang bergeser mengikuti menu aktif */}
        <li aria-hidden className={`absolute left-0 top-2 flex w-1/5 justify-center transition-[transform,opacity] duration-300 ease-pegas ${index < 0 ? "opacity-0" : ""}`} style={{ transform: `translateX(${Math.max(index, 0) * 100}%)` }}>
          <span className="h-8 w-14 rounded-full bg-marka" />
        </li>
        {ITEMS.map(({ href, label, icon: Icon }, i) => (
          <li key={href}>
            <Link href={href} aria-current={i === index ? "page" : undefined} className={`relative flex h-[68px] flex-col items-center gap-1 pt-2 text-[11px] font-semibold transition-transform active:scale-90 ${i === index ? "text-tinta" : "text-abu"}`}>
              <span className={`flex h-8 items-center transition-colors ${i === index ? "text-di-marka" : ""}`}><Icon className="size-[22px]" aria-hidden /></span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SideNav({ admin, pending }: { admin: boolean; pending: number }) {
  const path = usePathname();
  const unread = useUnread();
  const notices = useNotices();
  const items = [
    ...ITEMS.slice(0, 2),
    { href: "/chat", label: "Chat", icon: MessageCircle, count: unread },
    { href: "/notifikasi", label: "Notifikasi", icon: Bell, count: notices },
    ...ITEMS.slice(2),
    ...(admin ? [{ href: "/admin", label: "Panel admin", icon: ShieldCheck, count: pending }] : []),
  ] as { href: string; label: string; icon: typeof House; count?: number }[];
  return (
    <nav aria-label="Navigasi utama" className="hidden lg:block">
      <ul className="sticky top-22 space-y-1">
        {items.map(({ href, label, icon: Icon, count }) => {
          const on = isActive(path, href);
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? "page" : undefined} className={`flex min-h-12 items-center gap-3 rounded-full px-4 font-semibold transition-[background-color,color,transform] active:scale-[0.97] ${on ? "bg-marka text-di-marka" : "text-abu hover:bg-kartu hover:text-tinta"}`}>
                <Icon className="size-5" aria-hidden /> {label}
                {Boolean(count) && <span className={`badge-count ml-auto ${on ? "!bg-di-marka !text-marka" : ""}`}>{count}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function ChatLink() {
  const unread = useUnread();
  return (
    <Link href="/chat" className="icon-btn relative lg:hidden" aria-label={unread ? `Chat, ${unread} pesan belum dibaca` : "Chat"}>
      <MessageCircle className="size-6" aria-hidden />
      {unread > 0 && <span key={unread} className="badge-count absolute right-0 top-0 animate-pop">{unread > 99 ? "99+" : unread}</span>}
    </Link>
  );
}

export function BellLink() {
  const n = useNotices();
  return (
    <Link href="/notifikasi" className="icon-btn relative lg:hidden" aria-label={n ? `Notifikasi, ${n} baru` : "Notifikasi"}>
      <Bell className="size-6" aria-hidden />
      {n > 0 && <span key={n} className="badge-count absolute right-0 top-0 animate-pop">{n > 99 ? "99+" : n}</span>}
    </Link>
  );
}

const ADMIN = [
  ["/admin", "Ringkasan"],
  ["/admin/alumni", "Alumni"],
  ["/admin/tim", "Tim admin"],
  ["/admin/event", "Event"],
  ["/admin/donasi", "Donasi"],
  ["/admin/moderasi", "Moderasi"],
  ["/admin/tampilan", "Tampilan"],
  ["/admin/jurusan", "Jurusan"],
];
export function AdminNav() {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (el && nav.current) nav.current.scrollTo({ left: el.offsetLeft - nav.current.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [path]);
  return (
    <nav ref={nav} aria-label="Navigasi admin" className="no-bar relative flex gap-2 overflow-x-auto px-4 py-1 sm:px-0">
      {ADMIN.map(([href, label]) => (
        <Link key={href} href={href} className="tab" aria-current={(href === "/admin" ? path === href : path.startsWith(href)) ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
