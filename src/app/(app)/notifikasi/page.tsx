import type { NotificationType } from "@prisma/client";
import { BadgeCheck, Bell, CalendarDays, HandHeart, Heart, MessageCircle, ShieldCheck, UsersRound, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { MarkRead } from "@/components/mark-read";
import { PushSettings } from "@/components/push";
import { Avatar, Empty, PageTitle } from "@/components/ui";
import { requireMember } from "@/lib/auth";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Notifikasi" };
const ICON: Record<NotificationType, LucideIcon> = { KOMENTAR: MessageCircle, SUKA: Heart, GRUP: UsersRound, EVENT: CalendarDays, DONASI: HandHeart, AKUN: BadgeCheck, ADMIN: ShieldCheck };

export default async function Page() {
  const me = await requireMember();
  const items = await db.notification.findMany({
    where: { userId: me.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 60,
    include: { actor: { select: { name: true, photo: true, graduationYear: true } } },
  });
  return (
    <div className="max-w-2xl space-y-4">
      <PageTitle title="Notifikasi" />
      <PushSettings />
      {items.some((n) => !n.readAt) && <MarkRead />}
      {items.length ? (
        <ul className="panel space-y-1 p-2">
          {items.map((n) => {
            const Icon = ICON[n.type];
            return (
              <li key={n.id}>
                <Link href={n.href} className={`flex items-start gap-3 rounded-xl p-3 ${n.readAt ? "row-link" : "bg-wear-soft"}`}>
                  <span className="relative shrink-0">
                    {n.actor ? <Avatar name={n.actor.name} photo={n.actor.photo} year={n.actor.graduationYear} size={46} /> : <span className="flex size-[46px] items-center justify-center rounded-full bg-wear text-white"><Icon className="size-5" aria-hidden /></span>}
                    {n.actor && <span className="absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full bg-marka text-di-marka"><Icon className="size-3.5" aria-hidden /></span>}
                  </span>
                  <span className="min-w-0 flex-1"><span className={`block leading-snug [overflow-wrap:anywhere] ${n.readAt ? "" : "font-semibold"}`}>{n.text}</span><span className="text-sm text-abu">{timeAgo(n.createdAt)}</span></span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <Empty icon={Bell} title="Belum ada notifikasi">Komentar, suka, event baru, dan kabar donasi akan muncul di sini.</Empty>}
    </div>
  );
}
