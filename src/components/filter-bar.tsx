"use client";
import { ChevronDown, LoaderCircle, Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

type Filter = { name: string; label: string; value: string; options: { value: string; label: string }[] };

/** Filter disimpan di URL sehingga hasilnya bisa dibagikan dan tombol kembali bekerja. */
export function FilterBar({ query, placeholder, filters }: { query: string; placeholder: string; filters: Filter[] }) {
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const router = useRouter();
  const path = usePathname();
  const active = filters.filter((f) => f.value).length;
  const [open, setOpen] = useState(active > 0);
  const [pending, start] = useTransition();

  const apply = () => {
    clearTimeout(timer.current);
    const q = new URLSearchParams();
    for (const [k, v] of new FormData(form.current!)) if (String(v).trim()) q.set(k, String(v).trim());
    start(() => router.replace(q.size ? `${path}?${q}` : path, { scroll: false }));
  };

  return (
    <form ref={form} role="search" className="panel space-y-3 p-4" onSubmit={(e) => { e.preventDefault(); apply(); }}>
      <div className="relative">
        {pending ? <LoaderCircle className="absolute left-3 top-3 size-5 animate-spin text-abu" /> : <Search className="absolute left-3 top-3 size-5 text-abu" aria-hidden />}
        <input name="cari" type="search" defaultValue={query} aria-label={placeholder} placeholder={placeholder} className="input pl-10" onChange={() => { clearTimeout(timer.current); timer.current = setTimeout(apply, 350); }} />
      </div>
      {filters.length > 0 && (
        <>
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-9 items-center gap-1.5 text-sm font-semibold text-tautan md:hidden">
            Filter{active > 0 && ` (${active})`} <ChevronDown className={`size-4 ${open ? "rotate-180" : ""}`} aria-hidden />
          </button>
          <div className={`grid-cols-2 gap-3 md:grid md:grid-cols-4 ${open ? "grid" : "hidden"}`}>
            {filters.map((f) => (
              <select key={f.name} name={f.name} defaultValue={f.value} aria-label={f.label} className="input !text-sm" onChange={apply}>
                <option value="">{f.label}</option>
                {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ))}
          </div>
        </>
      )}
    </form>
  );
}
