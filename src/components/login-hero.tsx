import type { SiteSettings } from "@/lib/settings-default";
import { fileUrl } from "@/lib/format";
import { SCHOOL } from "@/lib/constants";
import { Patch } from "./ui";
import { Brand } from "./brand";

export type HeroSettings = Pick<SiteSettings, "loginLayout" | "loginTitle" | "loginText" | "logo"> & { image: string | null };
export const heroOf = (s: SiteSettings): HeroSettings => ({ ...s, image: s.loginImage && fileUrl(s.loginImage) });

const years = (n: number) => {
  const last = new Date().getFullYear();
  return Array.from({ length: n }, (_, i) => last - i).filter((y) => y >= SCHOOL.firstGraduationYear);
};

/** Dipakai di halaman masuk dan di pratinjau admin, sehingga keduanya selalu sama. */
export function LoginHero({ s, small }: { s: HeroSettings; small?: boolean }) {
  const photo = s.loginLayout === "foto" && s.image;
  const big = !small;
  return (
    <div className={`relative isolate flex flex-col justify-between gap-6 overflow-hidden bg-wear-dark text-white ${small ? "p-5" : "px-5 pb-10 pt-5 lg:p-12"} ${photo ? (small ? "min-h-64" : "min-h-72") : ""}`}>
      {photo && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.image!} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
          <span className="absolute inset-0 -z-10 bg-wear-dark/70" />
        </>
      )}
      <Brand light logo={s.logo} />
      <div>
        <p className={`max-w-lg font-extrabold leading-[1.12] tracking-tight [overflow-wrap:anywhere] ${big ? "text-[1.7rem] lg:text-5xl" : "text-2xl"}`}>{s.loginTitle}</p>
        {s.loginText && <p className={`mt-3 max-w-md text-white/90 ${big ? "text-sm lg:text-base" : "text-sm"}`}>{s.loginText}</p>}
      </div>
      {!photo && (
        <div aria-hidden className={`no-bar flex gap-2 overflow-hidden ${big ? "-mx-5 px-5 lg:mx-0 lg:max-w-lg lg:flex-wrap lg:gap-3 lg:px-0" : "-mx-5 px-5"}`}>
          {years(big ? 24 : 10).map((y) => <Patch key={y} year={y} className={big ? "transition-transform duration-300 ease-pegas hover:-rotate-6 hover:scale-125 lg:!px-4 lg:!py-3 lg:!text-2xl" : ""} />)}
        </div>
      )}
    </div>
  );
}
