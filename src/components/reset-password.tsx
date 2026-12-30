"use client";
import { useState } from "react";
import { resetPassword } from "@/actions/admin";
import { ActionButton } from "./action-button";
import { CopyButton } from "./copy-button";

export function ResetPassword({ id, name }: { id: string; name: string }) {
  const [password, setPassword] = useState<string>();
  if (password)
    return (
      <div className="w-full rounded-lg bg-marka-soft p-4 text-sm">
        <p>Kata sandi sementara untuk {name}. Sampaikan langsung ke orangnya; tidak akan ditampilkan lagi.</p>
        <p className="mt-2 flex flex-wrap items-center gap-3"><code className="text-lg font-bold">{password}</code><CopyButton value={password} label="Salin" /></p>
      </div>
    );
  return (
    <ActionButton
      action={async () => { const r = await resetPassword(id); if (r.password) setPassword(r.password); return { ok: r.ok, error: r.error }; }}
      confirm={{ title: `Atur ulang kata sandi ${name}?`, body: "Kata sandi lama langsung tidak berlaku. Pastikan permintaan ini benar dari orangnya.", button: "Atur ulang" }}
    >Atur ulang sandi</ActionButton>
  );
}
