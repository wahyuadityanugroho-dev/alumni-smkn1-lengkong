import { Megaphone } from "lucide-react";
import { Brand } from "@/components/brand";
import { heroOf, LoginHero } from "@/components/login-hero";
import { getSettings } from "@/lib/settings";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const notice = s.loginNotice && (
    <p className="mb-7 flex gap-3 rounded-2xl bg-marka-soft p-4 text-sm"><Megaphone className="size-5 shrink-0 text-kuning-tua" aria-hidden /><span className="whitespace-pre-line [overflow-wrap:anywhere]">{s.loginNotice}</span></p>
  );
  if (s.loginLayout === "polos")
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
        <Brand logo={s.logo} />
        <p className="mt-6 max-w-sm text-center text-abu">{s.loginTitle}</p>
        <main className="mt-6 w-full max-w-md rounded-3xl bg-kartu p-6 sm:p-8">{notice}{children}</main>
      </div>
    );
  return (
    <div className="min-h-dvh bg-kartu lg:grid lg:grid-cols-[1.1fr_1fr]">
      <LoginHero s={heroOf(s)} />
      {/* Panel formulir menindih gambar di HP agar terasa seperti lembar yang ditarik ke atas */}
      <main className="relative -mt-5 rounded-t-3xl bg-kartu lg:mt-0 lg:flex lg:items-center lg:rounded-none"><div className="mx-auto w-full max-w-md px-5 py-8">{notice}{children}</div></main>
    </div>
  );
}
