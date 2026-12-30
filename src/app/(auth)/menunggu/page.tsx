import { Clock3, OctagonX } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { logout } from "@/actions/auth";
import { Patch } from "@/components/ui";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Status pendaftaran" };

export default async function Page() {
  const user = await getUser();
  if (!user) redirect("/masuk");
  if (user.status === "APPROVED") redirect("/");
  const rejected = user.status === "REJECTED";
  const Icon = rejected ? OctagonX : Clock3;
  return (
    <>
      <Icon className={`size-10 ${rejected ? "text-merah" : "text-tautan"}`} aria-hidden />
      <h1 className="mt-4 text-2xl font-extrabold tracking-tight">{rejected ? "Pendaftaran belum bisa diterima" : "Data Anda sedang diperiksa admin"}</h1>
      <p className="mt-3 text-abu">
        {rejected ? "Admin memberi catatan berikut. Hubungi admin alumni bila data Anda sebenarnya sudah benar." : "Setelah disetujui, Anda bisa langsung masuk ke semua fitur. Buka kembali halaman ini untuk melihat statusnya."}
      </p>
      {rejected && user.rejectReason && <p className="mt-4 rounded-lg bg-merah-soft p-4 text-sm">{user.rejectReason}</p>}
      <div className="mt-6 rounded-2xl bg-lantai p-4">
        <p className="font-bold">{user.name}</p>
        <p className="mb-3 text-sm text-abu">{user.email}</p>
        <Patch code={user.major.code} year={user.graduationYear} />
      </div>
      <div className="mt-6 flex gap-3">
        {/* Muat ulang penuh agar status terbaru dibaca dari server */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/menunggu" className="btn btn-primary">Periksa status</a>
        <form action={logout}><button className="btn btn-quiet">Keluar</button></form>
      </div>
    </>
  );
}
