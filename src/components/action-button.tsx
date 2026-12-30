"use client";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import type { ActionState } from "@/lib/action";
import { celebrate } from "@/lib/celebrate";
import { useToast } from "./toast";

type Props = {
  action: (reason: string) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  /** Tampilkan dialog konfirmasi sebelum menjalankan. */
  confirm?: { title: string; body: string; button: string };
  /** Minta alasan tertulis di dalam dialog. */
  reasonLabel?: string;
  /** Rayakan keberhasilan dengan animasi kecil. */
  festive?: boolean;
};

export function ActionButton({ action, children, className = "btn btn-quiet", confirm, reasonLabel, festive }: Props) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const reason = useRef<HTMLTextAreaElement>(null);
  const toast = useToast();
  const router = useRouter();
  const id = useId();

  const run = () =>
    start(async () => {
      const r = await action(reason.current?.value ?? "");
      if (!r.ok) {
        if (reasonLabel) setError(r.error);
        else {
          dialog.current?.close();
          toast({ text: r.error ?? "Gagal diproses. Coba lagi.", bad: true });
        }
        return;
      }
      dialog.current?.close();
      if (festive && button.current) celebrate(button.current);
      if (r.message) toast({ text: r.message });
      if (r.redirectTo) router.push(r.redirectTo);
    });

  return (
    <>
      <button ref={button} type="button" className={className} disabled={pending} onClick={() => (confirm ? dialog.current?.showModal() : run())}>
        {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
        {children}
      </button>
      {confirm && (
        <dialog ref={dialog} aria-labelledby={id} className="sheet">
          <h2 id={id} className="text-lg font-bold">{confirm.title}</h2>
          <p className="mt-2 text-sm text-abu">{confirm.body}</p>
          {reasonLabel && (
            <label className="mt-4 block text-sm font-semibold">
              {reasonLabel}
              <textarea ref={reason} rows={3} maxLength={300} className="input mt-1.5 font-normal" aria-invalid={Boolean(error)} />
              {error && <span role="alert" className="mt-1 block text-merah">{error}</span>}
            </label>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className="btn btn-quiet" onClick={() => dialog.current?.close()}>Batal</button>
            <button type="button" className="btn bg-merah text-kartu hover:brightness-90" disabled={pending} onClick={run}>{confirm.button}</button>
          </div>
        </dialog>
      )}
    </>
  );
}
