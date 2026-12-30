"use client";
import { X } from "lucide-react";
import { useRef } from "react";

/** Foto yang bisa diketuk untuk dilihat penuh. */
export function Photo({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="block w-full" aria-label={`Perbesar: ${alt}`} onClick={() => dialog.current?.showModal()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" className={className} />
      </button>
      <dialog ref={dialog} aria-label={alt} onClick={() => dialog.current?.close()} className="m-0 h-dvh max-h-none w-dvw max-w-none bg-black/90 p-0">
        <span className="flex size-full items-center justify-center p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} loading="lazy" className="max-h-full max-w-full object-contain" />
        </span>
        <button type="button" aria-label="Tutup foto" className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-full bg-black/60 text-white"><X className="size-6" /></button>
      </dialog>
    </>
  );
}
