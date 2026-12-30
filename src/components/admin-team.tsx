"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createAdmin, setAdmin } from "@/actions/admin";
import { CopyButton } from "./copy-button";
import { ActionForm, Input, Select, Submit } from "./form";
import { PeoplePicker } from "./people-picker";
import { useToast } from "./toast";
import type { Person } from "./ui";

type Option = { value: string | number; label: string };

export function CreateAdmin({ years, majors }: { years: Option[]; majors: Option[] }) {
  const [made, setMade] = useState<{ email: string; password: string }>();
  return (
    <div className="space-y-4">
      {made && (
        <div role="status" className="animate-muncul rounded-2xl bg-marka-soft p-4 text-sm">
          <p>Sampaikan langsung kepada pemilik akun. Kata sandi ini tidak akan ditampilkan lagi.</p>
          <p className="mt-2">{made.email}</p>
          <p className="mt-1 flex flex-wrap items-center gap-3"><code className="text-lg font-bold">{made.password}</code><CopyButton value={made.password} label="Salin" /></p>
        </div>
      )}
      <ActionForm className="space-y-4" action={async (form) => {
        const { password, ...r } = await createAdmin(form);
        if (password) setMade({ email: String(form.get("email")), password });
        return r;
      }}>
        <Input name="name" label="Nama lengkap" maxLength={100} />
        <Input name="email" label="Email" type="email" inputMode="email" autoComplete="off" />
        <div className="grid grid-cols-2 gap-3"><Select name="graduationYear" label="Tahun lulus" placeholder="Pilih" options={years} /><Select name="majorId" label="Jurusan" placeholder="Pilih" options={majors} /></div>
        <Submit>Buat akun admin</Submit>
      </ActionForm>
    </div>
  );
}

export function PromoteAdmin() {
  const [person, setPerson] = useState<Person>();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const router = useRouter();
  return (
    <>
      <PeoplePicker onPick={(p) => { setPerson(p); dialog.current?.showModal(); }} />
      <dialog ref={dialog} className="sheet" aria-labelledby="angkat-admin">
        <h2 id="angkat-admin" className="text-lg font-bold">Jadikan {person?.name} admin?</h2>
        <p className="mt-2 text-sm text-abu">Admin bisa mengelola semua akun, donasi, konten, dan tampilan.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn btn-quiet" onClick={() => dialog.current?.close()}>Batal</button>
          <button className="btn btn-primary" disabled={busy} onClick={async () => {
            setBusy(true);
            const r = await setAdmin(person!.id, true).catch(() => ({ error: "Gagal diproses. Periksa koneksi internet.", ok: false, message: undefined }));
            setBusy(false);
            dialog.current?.close();
            toast({ text: r.message ?? r.error ?? "", bad: !r.ok });
            if (r.ok) router.refresh();
          }}>Jadikan admin</button>
        </div>
      </dialog>
    </>
  );
}
