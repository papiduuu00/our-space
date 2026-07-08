"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  CalendarDays,
  ShoppingCart,
  ChefHat,
  NotebookPen,
  Images,
  Target,
  Settings,
  LogOut,
  MoreHorizontal,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSession } from "@/hooks/useSession";
import { Avatar } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SettingsModal } from "@/components/SettingsModal";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
};

const NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/shopping", label: "Shopping", icon: ShoppingCart },
  { href: "/meals", label: "Cookbook", icon: ChefHat },
  { href: "/notes", label: "Notes", icon: NotebookPen },
  { href: "/gallery", label: "Gallery", icon: Images },
  { href: "/goals", label: "Goals", icon: Target },
];

const BOTTOM = NAV.slice(0, 4); // Home, Calendar, Shopping, Cookbook
const MORE = NAV.slice(4); // Notes, Gallery, Goals

function useIsActive() {
  const pathname = usePathname();
  return (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const isActive = useIsActive();

  return (
    <div className="min-h-dvh md:flex">
      {/* ---- Desktop sidebar ---- */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-surface/60 px-3 py-5 md:flex">
        <BrandMark />
        <nav className="mt-6 flex flex-1 flex-col gap-1">
          {NAV.map((item) => (
            <SidebarLink key={item.href} item={item} active={isActive(item.href)} />
          ))}
        </nav>
        <ProfileFooter onSettings={() => setSettingsOpen(true)} />
      </aside>

      {/* ---- Main column ---- */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-canvas/85 px-4 py-3 backdrop-blur md:hidden">
          <BrandMark />
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <button
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
              className="grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <Settings size={20} />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-28 sm:px-6 md:pb-10">
          {children}
        </main>
      </div>

      {/* ---- Mobile bottom nav ---- */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t bg-surface/95 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur md:hidden"
        aria-label="Primary"
      >
        {BOTTOM.map((item) => (
          <BottomLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
        <button
          onClick={() => setMoreOpen(true)}
          className="flex flex-1 flex-col items-center gap-1 py-1.5 text-[11px] font-medium"
          style={{
            color: MORE.some((m) => isActive(m.href))
              ? "var(--color-primary)"
              : "var(--color-faint)",
          }}
        >
          <MoreHorizontal size={22} />
          More
        </button>
      </nav>

      {/* ---- "More" sheet (mobile) ---- */}
      {moreOpen && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true">
          <div
            className="animate-fade-in absolute inset-0"
            style={{ background: "var(--color-scrim)" }}
            onClick={() => setMoreOpen(false)}
          />
          <div className="animate-fade-up card absolute inset-x-0 bottom-0 rounded-b-none pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between px-5 py-4">
              <span className="section-title text-lg text-ink">More</span>
              <button
                onClick={() => setMoreOpen(false)}
                aria-label="Close"
                className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-surface-2"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 px-4 pb-2">
              {MORE.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-3 rounded-2xl border px-4 py-4"
                    style={{
                      borderColor: active
                        ? "var(--color-primary)"
                        : "var(--color-line)",
                      background: active
                        ? "var(--color-primary-soft)"
                        : "var(--color-surface)",
                      color: active
                        ? "var(--color-primary-hover)"
                        : "var(--color-ink)",
                    }}
                  >
                    <Icon size={20} />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <div className="space-y-2 px-4 pt-2">
              <div
                className="flex items-center justify-between rounded-2xl border px-4 py-3"
                style={{ borderColor: "var(--color-line)" }}
              >
                <span className="font-medium text-ink">Dark mode</span>
                <ThemeToggle />
              </div>
              <button
                onClick={() => {
                  setMoreOpen(false);
                  setSettingsOpen(true);
                }}
                className="flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-ink"
                style={{ borderColor: "var(--color-line)" }}
              >
                <Settings size={20} />
                <span className="font-medium">Settings</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

function BrandMark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-2">
      <span
        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white"
        style={{ background: "var(--color-primary)" }}
      >
        <span className="font-display text-sm font-semibold">K&amp;D</span>
      </span>
      <span className="section-title text-lg leading-none text-ink">
        Our Space
      </span>
    </Link>
  );
}

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] font-medium transition-colors hover:bg-surface-2"
      style={{
        background: active ? "var(--color-primary-soft)" : "transparent",
        color: active ? "var(--color-primary-hover)" : "var(--color-muted)",
      }}
      aria-current={active ? "page" : undefined}
    >
      <Icon size={20} />
      {item.label}
    </Link>
  );
}

function BottomLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className="flex flex-1 flex-col items-center gap-1 py-1.5 text-[11px] font-medium"
      style={{ color: active ? "var(--color-primary)" : "var(--color-faint)" }}
      aria-current={active ? "page" : undefined}
    >
      <Icon size={22} />
      {item.label}
    </Link>
  );
}

function ProfileFooter({ onSettings }: { onSettings: () => void }) {
  const { me } = useSession();
  const router = useRouter();

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="mt-2 border-t pt-3">
      <div
        className="mb-2 flex items-center justify-between rounded-xl px-3 py-2"
        style={{ background: "var(--color-surface-2)" }}
      >
        <span className="text-sm font-medium text-muted">Dark mode</span>
        <ThemeToggle />
      </div>
      <div className="flex items-center gap-3 px-2 py-2">
        <Avatar profile={me} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">
            {me?.name ?? "You"}
          </p>
          <p className="text-xs text-faint">Signed in</p>
        </div>
      </div>
      <div className="mt-1 flex gap-1">
        <button
          onClick={onSettings}
          className="btn btn-ghost flex-1 justify-start px-3 text-sm"
        >
          <Settings size={18} /> Settings
        </button>
        <button
          onClick={signOut}
          aria-label="Sign out"
          className="grid h-11 w-11 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <LogOut size={18} />
        </button>
      </div>
    </div>
  );
}
