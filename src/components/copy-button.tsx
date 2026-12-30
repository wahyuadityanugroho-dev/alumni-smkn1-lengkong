"use client";
import { Copy } from "lucide-react";
import { useToast } from "./toast";
export function CopyButton({ value, label }: { value: string; label: string }) {
  const toast = useToast();
  return (
    <button type="button" className="btn btn-quiet" onClick={async () => {
      try { await navigator.clipboard.writeText(value); toast({ text: "Disalin" }); }
      catch { toast({ text: "Gagal menyalin. Tekan lama teksnya untuk menyalin manual.", bad: true }); }
    }}><Copy className="size-4" aria-hidden />{label}</button>
  );
}
