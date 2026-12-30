import { UsersRound } from "lucide-react";
import { fileUrl } from "@/lib/format";
export function GroupAvatar({ photo, size = 44 }: { photo: string | null; size?: number }) {
  return photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={fileUrl(photo)} alt="" className="shrink-0 rounded-2xl object-cover" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-2xl bg-wear text-white" style={{ width: size, height: size }}><UsersRound style={{ width: size * 0.48 }} /></span>
  );
}
