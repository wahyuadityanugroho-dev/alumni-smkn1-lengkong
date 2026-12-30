import type { Person } from "@/components/ui";

export type ChatMessage = {
  id: string;
  conversationId: string;
  sender: Person;
  content: string;
  image: string | null;
  isSystem: boolean;
  deleted: boolean;
  createdAt: string;
  /** Penanda dari pengirim untuk mencocokkan gelembung sementara dengan pesan yang tersimpan. */
  nonce?: string;
};
export type ChatSummary = {
  id: string;
  isGroup: boolean;
  title: string;
  photo: string | null;
  person: Person | null;
  memberCount: number;
  unread: number;
  lastAt: string;
  preview: string;
};
export type ChatEvent =
  | { type: "message"; message: ChatMessage; title: string | null }
  | { type: "deleted"; conversationId: string; messageId: string }
  | { type: "read"; conversationId: string; userId: string; at: string }
  | { type: "typing"; conversationId: string; userId: string; name: string }
  | { type: "changed"; conversationId: string }
  | { type: "notification"; text: string; toast: boolean }
  | { type: "notifications-read" };
