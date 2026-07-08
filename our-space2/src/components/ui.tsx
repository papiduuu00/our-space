"use client";

import { Loader2 } from "lucide-react";
import type { Profile } from "@/lib/types";
import { memberStyle, AVATAR_BUCKET } from "@/lib/constants";
import { bucketUrl } from "@/lib/storage";

export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <Loader2
      size={size}
      className="animate-spin"
      style={{ color: "var(--color-faint)" }}
    />
  );
}

export function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner size={28} />
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="section-title text-2xl text-ink sm:text-[28px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  hint,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
      <div
        className="mb-4 grid h-14 w-14 place-items-center rounded-2xl"
        style={{ background: "var(--color-surface-2)", color: "var(--color-faint)" }}
      >
        {icon}
      </div>
      <p className="section-title text-lg text-ink">{title}</p>
      {hint && <p className="mt-1 max-w-xs text-sm text-muted">{hint}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Avatar({
  profile,
  size = 32,
}: {
  profile?: Profile | null;
  size?: number;
}) {
  const s = memberStyle(profile?.color);
  const initial = (profile?.name ?? "?").trim().charAt(0).toUpperCase();
  return (
    <span
      className="inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        background: s.bg,
        fontSize: size * 0.42,
      }}
      title={profile?.name}
      aria-hidden
    >
      {profile?.avatar_path ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={bucketUrl(AVATAR_BUCKET, profile.avatar_path)}
          alt=""
          className="h-full w-full object-cover"
        />
      ) : (
        initial
      )}
    </span>
  );
}

export function PersonBadge({ profile }: { profile?: Profile | null }) {
  if (!profile) return null;
  const s = memberStyle(profile.color);
  return (
    <span
      className="chip pl-1"
      style={{ background: s.soft, color: s.ink }}
    >
      <Avatar profile={profile} size={16} />
      {profile.name}
    </span>
  );
}
