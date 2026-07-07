"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { CheckCircle2, XCircle, Info } from "lucide-react";

type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; kind: ToastKind; message: string };

const ToastCtx = createContext<(message: string, kind?: ToastKind) => void>(
  () => {}
);

export function useToast() {
  return useContext(ToastCtx);
}

let counter = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const push = useCallback((message: string, kind: ToastKind = "success") => {
    const id = ++counter;
    setToasts((t) => [...t, { id, kind, message }]);
  }, []);

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[1000] flex flex-col items-center gap-2 px-4 sm:bottom-6"
      >
        {toasts.map((t) => (
          <Toast
            key={t.id}
            item={t}
            onDone={() => setToasts((all) => all.filter((x) => x.id !== t.id))}
          />
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

function Toast({ item, onDone }: { item: ToastItem; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [onDone]);

  const Icon =
    item.kind === "success"
      ? CheckCircle2
      : item.kind === "error"
        ? XCircle
        : Info;
  const color =
    item.kind === "success"
      ? "var(--color-sage)"
      : item.kind === "error"
        ? "var(--color-danger)"
        : "var(--color-david)";

  return (
    <div
      className="animate-pop pointer-events-auto flex items-center gap-2.5 rounded-full border bg-surface px-4 py-2.5 text-sm font-medium shadow-lg"
      style={{ borderColor: "var(--color-line)" }}
      role="status"
    >
      <Icon size={18} style={{ color }} />
      <span className="text-ink">{item.message}</span>
    </div>
  );
}
