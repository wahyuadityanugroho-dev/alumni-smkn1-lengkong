import { WifiOff } from "lucide-react";

export const metadata = { title: "Tidak ada koneksi" };
export default function Offline() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-3 px-6 text-center">
      <WifiOff className="size-10 text-tautan" aria-hidden />
      <h1 className="text-xl font-extrabold">Tidak ada koneksi internet</h1>
      <p className="text-abu">Sambungkan HP ke internet, lalu buka kembali berandanya.</p>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="btn btn-primary mt-2">Coba lagi</a>
    </main>
  );
}
