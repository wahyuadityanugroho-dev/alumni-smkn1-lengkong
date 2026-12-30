"use client";
import { usePathname } from "next/navigation";
import { ChatList } from "./chat-list";

/** HP: daftar atau percakapan. Layar lebar: keduanya berdampingan. */
export function ChatFrame({ children }: { children: React.ReactNode }) {
  const root = usePathname() === "/chat";
  return (
    <div className="lg:grid lg:h-[calc(100dvh-8.5rem)] lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-4">
      <div className={`min-h-[60dvh] lg:block lg:min-h-0 ${root ? "" : "hidden"}`}><ChatList /></div>
      <div className={`min-w-0 lg:block lg:min-h-0 lg:overflow-y-auto ${root ? "hidden" : ""}`}>{children}</div>
    </div>
  );
}
