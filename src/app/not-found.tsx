import Link from "next/link";
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-xl font-extrabold">Halaman tidak ditemukan</h1>
      <p className="text-abu">Tautannya mungkin salah, atau isinya sudah dihapus.</p>
      <Link href="/" className="btn btn-primary mt-2">Ke beranda</Link>
    </main>
  );
}
