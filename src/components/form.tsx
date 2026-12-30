"use client";
import { Eye, EyeOff, ImagePlus, LoaderCircle, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, Fragment, useContext, useEffect, useId, useRef, useState, useTransition } from "react";
import type { ActionState } from "@/lib/action";
import { shrink } from "@/lib/client-image";
import { useToast } from "./toast";

const FormCtx = createContext<{ state: ActionState; pending: boolean }>({ state: {}, pending: false });

/** Isian dipertahankan bila server menolak; hanya dikosongkan setelah berhasil. */
export function ActionForm({ action, children, className, onDone }: {
  action: (form: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  onDone?: () => void;
}) {
  const [state, setState] = useState<ActionState>({});
  const [pending, start] = useTransition();
  const [round, setRound] = useState(0);
  const router = useRouter();
  const toast = useToast();
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.fields) ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  return (
    <form
      ref={ref}
      noValidate
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const data = new FormData(e.currentTarget);
        start(async () => {
          try {
            const result = await action(data);
            setState(result ?? {});
            if (!result?.ok) return;
            if (result.message) toast({ text: result.message });
            if (result.redirectTo) {
              router.push(result.redirectTo);
              router.refresh();
            } else {
              ref.current?.reset();
              setRound((n) => n + 1);
            }
            onDone?.();
          } catch (err) {
            if (String((err as { digest?: string })?.digest).startsWith("NEXT_")) throw err;
            setState({ error: "Gagal mengirim. Periksa koneksi internet lalu coba lagi." });
          }
        });
      }}
    >
      <FormCtx value={{ state, pending }}>
        {state.error && <p role="alert" className="animate-muncul rounded-xl bg-merah-soft px-4 py-3 text-sm font-semibold text-merah-tua">{state.error}</p>}
        <Fragment key={round}>{children}</Fragment>
      </FormCtx>
    </form>
  );
}

export function Submit({ children, className = "btn btn-primary" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useContext(FormCtx);
  return (
    <button className={className} disabled={pending} aria-busy={pending}>
      {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

function useField(name: string, hint?: string) {
  const id = useId();
  const error = useContext(FormCtx).state.fields?.[name];
  return { id, error, aria: { id, name, "aria-invalid": Boolean(error), "aria-describedby": error || hint ? `${id}-d` : undefined } };
}

function Shell({ id, label, hint, error, optional, children }: {
  id: string; label: string; hint?: string; error?: string; optional?: boolean; children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label} {optional && <span className="font-normal text-abu">(opsional)</span>}
      </label>
      {children}
      {(error || hint) && <p id={`${id}-d`} className={`text-sm ${error ? "font-semibold text-merah" : "text-abu"}`}>{error ?? hint}</p>}
    </div>
  );
}

type Base = { name: string; label: string; hint?: string; optional?: boolean };

export function Input({ name, label, hint, optional, type = "text", ...rest }: Base & Omit<React.ComponentProps<"input">, "name">) {
  const f = useField(name, hint);
  const [shown, setShown] = useState(false);
  const isPassword = type === "password";
  return (
    <Shell id={f.id} label={label} hint={hint} error={f.error} optional={optional}>
      <div className="relative">
        <input {...rest} {...f.aria} type={isPassword && shown ? "text" : type} className={`input ${isPassword ? "pr-12" : ""}`} />
        {isPassword && (
          <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-abu">
            {shown ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        )}
      </div>
    </Shell>
  );
}

export function RupiahInput({ name, label, hint, optional, defaultValue, placeholder }: Base & { defaultValue?: number | null; placeholder?: string }) {
  const f = useField(name, hint);
  const format = (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 10);
    return d ? Number(d).toLocaleString("id-ID") : "";
  };
  const [value, setValue] = useState(format(String(defaultValue ?? "")));
  return (
    <Shell id={f.id} label={label} hint={hint} error={f.error} optional={optional}>
      <div className="relative">
        <span className="absolute inset-y-0 left-3 flex items-center text-abu">Rp</span>
        <input {...f.aria} inputMode="numeric" autoComplete="off" value={value} placeholder={placeholder} onChange={(e) => setValue(format(e.target.value))} className="input pl-10 tabular-nums" />
      </div>
    </Shell>
  );
}

export function Textarea({ name, label, hint, optional, rows = 4, ...rest }: Base & Omit<React.ComponentProps<"textarea">, "name">) {
  const f = useField(name, hint);
  return (
    <Shell id={f.id} label={label} hint={hint} error={f.error} optional={optional}>
      <textarea {...rest} {...f.aria} rows={rows} className="input" />
    </Shell>
  );
}

export function Select({ name, label, hint, optional, options, placeholder, defaultValue }: Base & {
  options: { value: string | number; label: string }[]; placeholder?: string; defaultValue?: string | number;
}) {
  const f = useField(name, hint);
  return (
    <Shell id={f.id} label={label} hint={hint} error={f.error} optional={optional}>
      <select {...f.aria} defaultValue={defaultValue ?? ""} className="input">
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Shell>
  );
}

export function Checkbox({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-5 accent-wear" />
      {label}
    </label>
  );
}

export function PhotoInput({ name = "photo", label = "Pilih foto", hint, compact, onPreview }: {
  name?: string; label?: string; hint?: string; compact?: boolean; onPreview?: (url: string | null) => void;
}) {
  const f = useField(name, hint);
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreviewState] = useState<string | null>(null);
  const setPreview = (url: string | null) => { setPreviewState(url); onPreview?.(url); };
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pick = async () => {
    const file = input.current?.files?.[0];
    if (!file || !input.current) return setPreview(null);
    const small = await shrink(file);
    const dt = new DataTransfer();
    dt.items.add(small);
    if (input.current) input.current.files = dt.files;
    setPreview(URL.createObjectURL(small));
  };
  return (
    <div className={compact && !preview ? "" : "space-y-2"}>
      <input ref={input} {...f.aria} type="file" accept="image/*" onChange={pick} className="peer sr-only" />
      {preview ? (
        <div className="relative w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Pratinjau foto yang dipilih" className="max-h-64 rounded-xl" />
          <button type="button" aria-label="Hapus foto" onClick={() => { if (input.current) input.current.value = ""; setPreview(null); }} className="absolute right-2 top-2 flex size-11 items-center justify-center rounded-full bg-tinta text-kartu">
            <X className="size-5" />
          </button>
        </div>
      ) : (
        <label htmlFor={f.id} className={`btn btn-quiet cursor-pointer peer-focus-visible:outline-3 peer-focus-visible:outline-marka ${compact ? "" : "w-full border-dashed py-6"}`}>
          <ImagePlus className="size-5" aria-hidden /> {label}
        </label>
      )}
      {(f.error || hint) && <p id={`${f.id}-d`} className={`text-sm ${f.error ? "font-semibold text-merah" : "text-abu"}`}>{f.error ?? hint}</p>}
    </div>
  );
}
