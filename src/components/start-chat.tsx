"use client";
import { MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { startChat } from "@/actions/chat";
import { ActionButton } from "./action-button";
import { PeoplePicker } from "./people-picker";
import { useToast } from "./toast";

export const ChatButton = ({ userId, className = "btn btn-primary" }: { userId: string; className?: string }) => (
  <ActionButton action={() => startChat(userId)} className={className}><MessageCircle className="size-5" aria-hidden />Kirim pesan</ActionButton>
);

export function NewChat() {
  const router = useRouter();
  const toast = useToast();
  return <PeoplePicker onPick={async (p) => {
    const r = await startChat(p.id).catch(() => null);
    if (r?.redirectTo) router.push(r.redirectTo);
    else toast({ text: r?.error ?? "Chat gagal dibuka. Periksa koneksi internet.", bad: true });
  }} />;
}
