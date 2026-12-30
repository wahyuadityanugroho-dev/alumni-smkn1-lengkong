"use client";
import { Check, LoaderCircle, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { searchPeople } from "@/actions/chat";
import { Avatar, Patch, workLine, type Person } from "./ui";

/** Tanpa onPick: mode pilih banyak untuk formulir grup. Dengan onPick: satu ketukan langsung memilih. */
export function PeoplePicker({ conversationId, onPick }: { conversationId?: string; onPick?: (p: Person) => void }) {
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Person[] | null>(null);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<Person[]>([]);

  useEffect(() => {
    let live = true;
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await searchPeople(q, conversationId);
        if (live) { setFound(r); setFailed(false); }
      } catch { if (live) setFailed(true); }
      if (live) setBusy(false);
    }, q ? 300 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [q, conversationId]);

  const has = (id: string) => picked.some((p) => p.id === id);
  const toggle = (p: Person) => (onPick ? onPick(p) : setPicked((x) => (has(p.id) ? x.filter((y) => y.id !== p.id) : [...x, p])));
  const rest = (found ?? []).filter((p) => !has(p.id));
  return (
    <div className="space-y-3">
      {picked.map((p) => <input key={p.id} type="hidden" name="members" value={p.id} />)}
      {picked.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Anggota terpilih">
          {picked.map((p) => (
            <li key={p.id} className="animate-pop"><button type="button" onClick={() => toggle(p)} aria-label={`Batalkan ${p.name}`} className="flex min-h-10 items-center gap-2 rounded-full bg-wear-soft pl-1 pr-3 text-sm font-semibold text-tautan"><Avatar name={p.name} photo={p.photo} year={p.graduationYear} size={32} />{p.name.split(" ")[0]}<X className="size-4" /></button></li>
          ))}
        </ul>
      )}
      <div className="relative">
        {busy ? <LoaderCircle className="absolute left-3.5 top-3.5 size-5 animate-spin text-abu" /> : <Search className="absolute left-3.5 top-3.5 size-5 text-abu" aria-hidden />}
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} className="input pl-11" aria-label="Cari alumni" placeholder="Nama, tahun lulus, atau kode jurusan" />
      </div>
      {!q && rest.length > 0 && (
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="font-semibold">Teman seangkatan</span>
          {!onPick && <button type="button" className="link min-h-10" onClick={() => setPicked((x) => [...x, ...rest])}>Pilih semua</button>}
        </div>
      )}
      <ul className="-mx-2 max-h-[26rem] overflow-y-auto">
        {rest.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => toggle(p)} className="row-link flex w-full items-center gap-3 rounded-xl p-2 text-left">
              <Avatar name={p.name} photo={p.photo} year={p.graduationYear} />
              <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className="font-bold">{p.name}</span><Patch code={p.major.code} year={p.graduationYear} /></span><span className="block truncate text-sm text-abu">{workLine(p) ?? `Lulusan ${p.graduationYear}`}</span></span>
              {!onPick && <Check className="size-5 text-garis" aria-hidden />}
            </button>
          </li>
        ))}
      </ul>
      {failed && <p role="alert" className="text-sm font-semibold text-merah">Pencarian gagal. Periksa koneksi internet lalu ketik ulang.</p>}
      {found && !busy && !rest.length && <p className="py-4 text-center text-sm text-abu">{q ? "Tidak ada alumni yang cocok." : "Cari alumni dengan mengetik namanya."}</p>}
    </div>
  );
}
