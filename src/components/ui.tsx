import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { fileUrl, initials } from "@/lib/format";

const PATCH_COLORS = ["#1d4f91", "#8a2f3b", "#1e6b52", "#6a4190", "#96480f", "#2a5c6b"];
export const cohortColor = (year: number) => PATCH_COLORS[year % PATCH_COLORS.length];

export function Patch({ code, year, className = "" }: { code?: string; year: number; className?: string }) {
  return (
    <span className={`patch ${className}`} style={{ backgroundColor: cohortColor(year) }}>
      {code ? `${code} ${year}` : year}
    </span>
  );
}

export function Avatar({ name, photo, year, size = 44 }: { name: string; photo: string | null; year: number; size?: number }) {
  return photo ? (
    // Foto sudah diperkecil saat diunggah dan butuh cookie sesi, jadi tidak lewat next/image.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={fileUrl(photo)} alt="" width={size} height={size} loading="lazy" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span
      aria-hidden
      className="font-plat inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.42, backgroundColor: cohortColor(year) }}
    >
      {initials(name)}
    </span>
  );
}

export type Person = {
  id: string;
  name: string;
  photo: string | null;
  graduationYear: number;
  jobTitle: string | null;
  company: string | null;
  major: { code: string };
};

export const workLine = (p: Pick<Person, "jobTitle" | "company">) =>
  p.jobTitle && p.company ? `${p.jobTitle} di ${p.company}` : p.jobTitle || p.company || null;

export function PersonRow({ person, note, size }: { person: Person; note?: string; size?: number }) {
  return (
    <Link href={`/direktori/${person.id}`} className="group flex min-w-0 items-center gap-3">
      <Avatar name={person.name} photo={person.photo} year={person.graduationYear} size={size} />
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-bold leading-snug group-hover:underline">{person.name}</span>
          <Patch code={person.major.code} year={person.graduationYear} />
        </span>
        <span className="block truncate text-sm text-abu">{note ?? workLine(person) ?? `Lulusan ${person.graduationYear}`}</span>
      </span>
    </Link>
  );
}

export function PageTitle({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 px-4 sm:px-0">
      <div>
        <h1 className="text-[1.65rem] font-extrabold leading-tight tracking-tight">{title}</h1>
        {children && <p className="mt-1 max-w-prose text-sm text-abu">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="panel flex flex-col items-center gap-2 px-6 py-12 text-center">
      <span className="mb-1 flex size-16 items-center justify-center rounded-full bg-wear-soft text-tautan"><Icon className="size-7" aria-hidden /></span>
      <p className="font-bold">{title}</p>
      {children && <div className="max-w-sm text-sm text-abu">{children}</div>}
    </div>
  );
}

const TONES = {
  netral: "bg-lantai text-tinta",
  biru: "bg-wear-soft text-tautan",
  kuning: "bg-marka-soft text-kuning-tua",
  hijau: "bg-hijau-soft text-hijau-tua",
  merah: "bg-merah-soft text-merah-tua",
};
export type Tone = keyof typeof TONES;
export function Tag({ tone = "netral", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;
}

export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = Math.min(100, Math.floor((value / max) * 100));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-full bg-lantai">
      <div className="h-full origin-left animate-isi rounded-full bg-marka" style={{ width: `${pct}%`, minWidth: value > 0 ? 12 : 0 }} />
    </div>
  );
}

export function Prose({ text }: { text: string }) {
  return <p className="max-w-prose whitespace-pre-line leading-relaxed [overflow-wrap:anywhere]">{text}</p>;
}

export function DateBlock({ day, month }: { day: string; month: string }) {
  return (
    <span className="font-plat flex w-14 shrink-0 flex-col self-start overflow-hidden rounded-xl bg-lantai text-center font-semibold leading-none">
      <span className="bg-wear py-1 text-sm text-white">{month}</span>
      <span className="py-1.5 text-3xl">{day}</span>
    </span>
  );
}

export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Memuat" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="panel space-y-4 p-4">
          <div className="flex items-center gap-3">
            <div className="skeleton size-11 rounded-full" />
            <div className="flex-1 space-y-2"><div className="skeleton h-4 w-2/5" /><div className="skeleton h-3 w-3/5" /></div>
          </div>
          <div className="skeleton h-3 w-full" />
          <div className="skeleton h-3 w-4/5" />
        </div>
      ))}
    </div>
  );
}
