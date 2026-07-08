"use client";

import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";

/** A tasteful sliding sun/moon switch for light ↔ dark. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggle}
      className={`relative inline-flex h-8 w-[58px] shrink-0 items-center rounded-full border transition-colors ${className}`}
      style={{
        background: dark ? "var(--color-primary-soft)" : "var(--color-surface-2)",
        borderColor: "var(--color-line-strong)",
      }}
    >
      {/* track icons */}
      <Sun
        size={14}
        className="absolute left-1.5"
        style={{ color: dark ? "var(--color-faint)" : "var(--color-amber)" }}
      />
      <Moon
        size={13}
        className="absolute right-1.5"
        style={{ color: dark ? "var(--color-primary)" : "var(--color-faint)" }}
      />
      {/* knob */}
      <span
        className="relative z-10 grid h-6 w-6 place-items-center rounded-full transition-transform duration-200"
        style={{
          background: "var(--color-surface)",
          boxShadow: "var(--shadow-sm)",
          transform: dark ? "translateX(29px)" : "translateX(3px)",
        }}
      >
        {dark ? (
          <Moon size={13} style={{ color: "var(--color-primary)" }} />
        ) : (
          <Sun size={14} style={{ color: "var(--color-amber)" }} />
        )}
      </span>
    </button>
  );
}
