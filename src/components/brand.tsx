import { SCHOOL } from "@/lib/constants";
import { fileUrl } from "@/lib/format";

export function Brand({ light, logo }: { light?: boolean; logo: string | null }) {
  return (
    <span className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo ? fileUrl(logo) : "/icons/icon-192.png"} alt="" width={38} height={38} className="size-[38px] object-contain" />
      <span className={`leading-tight ${light ? "text-white" : ""}`}>
        <span className="block text-xs font-medium opacity-80">Alumni</span>
        <span className="block font-extrabold tracking-tight">{SCHOOL.name}</span>
      </span>
    </span>
  );
}
