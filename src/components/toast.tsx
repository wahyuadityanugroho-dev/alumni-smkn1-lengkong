"use client";
import { CircleAlert, CircleCheck } from "lucide-react";
import { createContext, useCallback, useContext, useRef, useState } from "react";

type Toast = { text: string; bad?: boolean };
const Ctx = createContext<(t: Toast) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((t: Toast) => {
    clearTimeout(timer.current);
    setToast(t);
    timer.current = setTimeout(() => setToast(null), 4500);
  }, []);
  return (
    <Ctx value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center lg:bottom-8">
        {toast && (
          <p className="flex max-w-md animate-muncul items-center gap-2.5 rounded-2xl bg-tinta px-4 py-3 text-sm font-semibold text-kartu">
            {toast.bad ? <CircleAlert className="size-5 shrink-0 text-marka" /> : <CircleCheck className="size-5 shrink-0 text-marka" />}
            {toast.text}
          </p>
        )}
      </div>
    </Ctx>
  );
}
