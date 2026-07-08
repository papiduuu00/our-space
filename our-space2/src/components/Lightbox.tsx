"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Full-screen image viewer. Click the backdrop, press Esc, or hit the ✕ to
 * close. Left/right arrows (and keys) move between photos.
 */
export function Lightbox({
  urls,
  startIndex = 0,
  onClose,
}: {
  urls: string[] | null;
  startIndex?: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(startIndex);

  useEffect(() => {
    setIndex(startIndex);
  }, [startIndex, urls]);

  useEffect(() => {
    if (!urls) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, urls.length - 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [urls, onClose]);

  if (!urls || urls.length === 0 || typeof document === "undefined") return null;

  const hasPrev = index > 0;
  const hasNext = index < urls.length - 1;

  return createPortal(
    <div
      className="animate-fade-in fixed inset-0 z-[1100] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.9)" }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
    >
      <button
        onClick={onClose}
        aria-label="Close"
        className="absolute top-4 right-4 z-10 grid h-11 w-11 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15"
      >
        <X size={24} />
      </button>

      {hasPrev && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIndex((i) => i - 1);
          }}
          aria-label="Previous photo"
          className="absolute left-3 z-10 grid h-11 w-11 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15 sm:left-5"
        >
          <ChevronLeft size={26} />
        </button>
      )}
      {hasNext && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIndex((i) => i + 1);
          }}
          aria-label="Next photo"
          className="absolute right-3 z-10 grid h-11 w-11 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15 sm:right-5"
        >
          <ChevronRight size={26} />
        </button>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={urls[index]}
        alt=""
        onClick={(e) => e.stopPropagation()}
        className="animate-pop max-h-[90dvh] max-w-full rounded-lg object-contain shadow-2xl"
      />

      {urls.length > 1 && (
        <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-sm font-medium text-white/90">
          {index + 1} / {urls.length}
        </span>
      )}
    </div>,
    document.body
  );
}
