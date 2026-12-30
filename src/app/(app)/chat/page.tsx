import { MessagesSquare } from "lucide-react";
import { requireMember } from "@/lib/auth";
export default async function Page() {
  await requireMember();
  return <div className="panel flex h-full flex-col items-center justify-center gap-3 text-abu"><MessagesSquare className="size-10" aria-hidden /><p>Pilih percakapan di sebelah kiri</p></div>;
}
