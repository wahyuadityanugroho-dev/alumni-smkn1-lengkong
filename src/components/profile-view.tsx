import type { Major, User } from "@prisma/client";
import { BriefcaseBusiness, GraduationCap, Layers, Link2, MapPin, MessageCircle } from "lucide-react";
import { waLink } from "@/lib/format";
import { ChatButton } from "./start-chat";
import { Avatar, cohortColor, Patch, Prose, workLine } from "./ui";

export function ProfileView({ user, own, actions }: { user: Omit<User, "passwordHash"> & { major: Major }; own?: boolean; actions?: React.ReactNode }) {
  const facts = [
    [GraduationCap, `${user.major.name}, lulus ${user.graduationYear}`],
    [BriefcaseBusiness, workLine(user)],
    [Layers, user.industry],
    [MapPin, user.city],
  ] as const;
  return (
    <section className="panel overflow-hidden">
      <div aria-hidden className="h-24 sm:h-28" style={{ backgroundColor: cohortColor(user.graduationYear), backgroundImage: "repeating-linear-gradient(90deg, rgb(255 255 255 / 0.5) 0 12px, transparent 12px 20px)", backgroundSize: "100% 2px", backgroundPosition: "0 10px", backgroundRepeat: "no-repeat" }} />
      <div className="px-5 pb-5">
      <div className="-mt-11">
        <span className="inline-block rounded-full bg-kartu p-1"><Avatar name={user.name} photo={user.photo} year={user.graduationYear} size={92} /></span>
        <div className="mt-2 min-w-0">
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight">{user.name}</h1>
          <Patch code={user.major.code} year={user.graduationYear} className="mt-2 !text-lg" />
        </div>
      </div>
      {user.bio && <div className="mt-5"><Prose text={user.bio} /></div>}
      <ul className="mt-5 space-y-2.5 text-sm">
        {facts.map(([Icon, text], i) => text && <li key={i} className="flex gap-2.5"><Icon className="size-5 shrink-0 text-abu" aria-hidden />{text}</li>)}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        {!own && <ChatButton userId={user.id} />}
        {!own && user.whatsapp && user.showWhatsapp && (
          <a href={waLink(user.whatsapp, `Halo ${user.name}, saya menemukan kontak Anda di aplikasi Alumni SMKN 1 Lengkong.`)} target="_blank" rel="noopener noreferrer" className="btn btn-wa"><MessageCircle className="size-5" aria-hidden />WhatsApp</a>
        )}
        {user.linkedin && <a href={user.linkedin} target="_blank" rel="noopener noreferrer nofollow" className="btn btn-quiet"><Link2 className="size-5" aria-hidden />LinkedIn</a>}
        {actions}
      </div>
      </div>
    </section>
  );
}
