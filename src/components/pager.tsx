import Link from "next/link";
export function Pager({ page, pages, path, params }: { page: number; pages: number; path: string; params: Record<string, string | undefined> }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => Boolean(e[1])));
    q.set("hal", String(p));
    return `${path}?${q}`;
  };
  return (
    <nav aria-label="Halaman" className="flex items-center justify-between px-4 sm:px-0">
      {page > 1 ? <Link className="btn btn-quiet" href={href(page - 1)}>Sebelumnya</Link> : <span />}
      <span className="text-sm text-abu">Halaman {page} dari {pages}</span>
      {page < pages ? <Link className="btn btn-quiet" href={href(page + 1)}>Berikutnya</Link> : <span />}
    </nav>
  );
}
export const pageNumber = (v?: string) => Math.max(1, Math.min(10_000, parseInt(v ?? "1", 10) || 1));
