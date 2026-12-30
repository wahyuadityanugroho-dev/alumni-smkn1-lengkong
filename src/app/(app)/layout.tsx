import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { ChatProvider } from "@/components/chat-provider";
import { BellLink, BottomNav, ChatLink, SideNav } from "@/components/nav";
import { PushSync } from "@/components/push";
import { Avatar } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { listConversations } from "@/lib/chat";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireMember();
  const admin = me.role === "ADMIN";
  const [chats, settings, notices, users, donations] = await Promise.all([
    listConversations(db, me.id),
    getSettings(),
    db.notification.count({ where: { userId: me.id, readAt: null } }),
    admin ? db.user.count({ where: { status: "PENDING" } }) : 0,
    admin ? db.donation.count({ where: { status: "PENDING" } }) : 0,
  ]);
  const pending = users + donations;
  return (
    <ChatProvider me={me.id} initial={chats} initialNotices={notices}>
      <PushSync />
      <header className="sticky top-0 z-40 bg-kartu/90 shadow-[0_1px_0_var(--color-garis)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 lg:px-6">
          <Link href="/" aria-label="Beranda"><Brand logo={settings.logo} /></Link>
          <div className="flex items-center gap-1">
            {admin && (
              <Link href="/admin" className="icon-btn relative lg:hidden" aria-label={`Panel admin${pending ? `, ${pending} menunggu verifikasi` : ""}`}>
                <ShieldCheck className="size-6" aria-hidden />
                {pending > 0 && <span className="badge-count absolute right-0 top-0">{pending}</span>}
              </Link>
            )}
            <ChatLink />
            <BellLink />
            <Link href="/profil" aria-label="Profil saya" className="ml-1 hidden transition-transform active:scale-90 lg:block"><Avatar name={me.name} photo={me.photo} year={me.graduationYear} size={38} /></Link>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl pb-28 pt-5 lg:grid lg:grid-cols-[208px_minmax(0,1fr)] lg:gap-8 lg:px-6 lg:pb-10 lg:pt-6">
        <SideNav admin={admin} pending={pending} />
        <main className="min-w-0 space-y-4 sm:px-4 lg:px-0">{children}</main>
      </div>
      <BottomNav />
    </ChatProvider>
  );
}
