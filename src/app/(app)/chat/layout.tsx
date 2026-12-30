import type { Metadata } from "next";
import { ChatFrame } from "@/components/chat-frame";
export const metadata: Metadata = { title: "Chat" };
export default function Layout({ children }: { children: React.ReactNode }) { return <ChatFrame>{children}</ChatFrame>; }
