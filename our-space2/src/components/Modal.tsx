"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Keep the latest onClose without re-triggering the open effect. Depending on
  // `onClose` directly (a new inline function each parent render) would re-run
  // this effect on every keystroke and steal focus from the field being typed.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    // move focus into the dialog once, when it opens
    const t = setTimeout(() => {
      ref.current
        ?.querySelector<HTMLElement>(
          "input, textarea, select, button, [tabindex]"
        )
        ?.focus();
    }, 40);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      clearTimeout(t);
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const maxW =
    size === "sm" ? "max-w-sm" : size === "lg" ? "max-w-2xl" : "max-w-lg";

  return createPortal(
    <div
      className="fixed inset-0 z-[900] flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="animate-fade-in absolute inset-0 backdrop-blur-[2px]"
        style={{ background: "var(--color-scrim)" }}
        onClick={onClose}
      />
      <div
        ref={ref}
        className={`animate-pop card relative z-10 m-0 w-full ${maxW} max-h-[92dvh] overflow-y-auto rounded-b-none sm:m-4 sm:rounded-[20px]`}
        style={{ boxShadow: "var(--shadow-lg)" }}
      >
        {title !== undefined && (
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-surface/95 px-5 py-4 backdrop-blur">
            <h2 className="section-title text-lg text-ink">{title}</h2>
            <button
              onClick={onClose}
              aria-label="Close"
              className="btn-ghost grid h-9 w-9 place-items-center rounded-full"
            >
              <X size={18} />
            </button>
          </div>
        )}
        <div className="px-5 py-5">{children}</div>
        {footer && (
          <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t bg-surface/95 px-5 py-4 backdrop-blur">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
