const TZ = "Asia/Jakarta";

export const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");

/** Rp1,5 jt / Rp20 jt, untuk ruang sempit. */
export function rupiahShort(n: number) {
  const f = (v: number) => v.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  if (n >= 1_000_000_000) return `Rp${f(n / 1_000_000_000)} M`;
  if (n >= 1_000_000) return `Rp${f(n / 1_000_000)} jt`;
  if (n >= 1_000) return `Rp${f(n / 1_000)} rb`;
  return rupiah(n);
}

export function salaryRange(min: number | null, max: number | null) {
  if (min && max) return min === max ? rupiahShort(min) : `${rupiahShort(min)} sampai ${rupiahShort(max)}`;
  if (min) return `Mulai ${rupiahShort(min)}`;
  if (max) return `Hingga ${rupiahShort(max)}`;
  return null;
}

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", { timeZone: TZ, ...o });

export const dateLong = (d: Date) => fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
export const dateShort = (d: Date) => fmt({ day: "numeric", month: "short", year: "numeric" }).format(d);
export const dayNumber = (d: Date) => fmt({ day: "numeric" }).format(d);
export const monthShort = (d: Date) => fmt({ month: "short" }).format(d);
export const timeWib = (d: Date) =>
  fmt({ hour: "2-digit", minute: "2-digit", hour12: false }).format(d).replace(":", ".") + " WIB";

export function timeAgo(d: Date, now = new Date()) {
  const s = Math.max(0, (now.getTime() - d.getTime()) / 1000);
  if (s < 60) return "Baru saja";
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} hari lalu`;
  return dateShort(d);
}

/** Nilai <input type="datetime-local"> selalu dianggap WIB, apa pun zona waktu server. */
export const parseWib = (v: string) => new Date(`${v.length === 10 ? v + "T23:59" : v}:00+07:00`);
export const toWibInput = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 16);

/** 0812.. / +62 812.. / 62812.. menjadi 62812..; null bila bukan nomor Indonesia yang wajar. */
export function normalizeWhatsapp(input: string) {
  let n = input.replace(/[\s().-]/g, "").replace(/^\+/, "");
  if (n.startsWith("0")) n = "62" + n.slice(1);
  else if (n.startsWith("8")) n = "62" + n;
  return /^628\d{7,12}$/.test(n) ? n : null;
}

export const waLink = (n: string, text?: string) =>
  `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");

export const fileUrl = (path: string) => `/api/files/${path}`;

export function greeting(d = new Date()) {
  const h = Number(fmt({ hour: "2-digit", hour12: false }).format(d).slice(0, 2)) % 24;
  return h < 4 ? "Selamat malam" : h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
}

/** Selisih hari kalender WIB. */
export function daysLeft(d: Date, now = new Date()) {
  const day = (x: Date) => Math.floor((x.getTime() + 7 * 3600_000) / 86_400_000);
  const n = day(d) - day(now);
  return n < 0 ? null : n === 0 ? "Hari ini" : n === 1 ? "Besok" : `${n} hari lagi`;
}
