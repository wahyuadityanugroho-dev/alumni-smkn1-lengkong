"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-sm flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-xl font-extrabold">Halaman gagal dimuat</h1>
      <p className="text-abu">Server sedang bermasalah atau koneksi terputus. Data Anda tetap aman.</p>
      <button className="btn btn-primary mt-2" onClick={reset}>Muat ulang</button>
    </main>
  );
}
