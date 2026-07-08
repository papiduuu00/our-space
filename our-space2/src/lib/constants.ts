import type { GoalType, EventOwner } from "./types";

/* ---- Member identity colors ------------------------------------- */
export type MemberColorKey = "kinga" | "david";

// `ink` is the vivid brand colour itself, which reads well on its own soft
// background in both light and dark themes.
export const MEMBER_COLORS: Record<
  string,
  { bg: string; soft: string; ink: string }
> = {
  kinga: {
    bg: "var(--color-kinga)",
    soft: "var(--color-kinga-soft)",
    ink: "var(--color-kinga)",
  },
  david: {
    bg: "var(--color-david)",
    soft: "var(--color-david-soft)",
    ink: "var(--color-david)",
  },
};

export function memberStyle(color: string | undefined) {
  return MEMBER_COLORS[color ?? ""] ?? MEMBER_COLORS.kinga;
}

/* ---- Event owners (whose schedule) ------------------------------ */
export const EVENT_OWNERS: Record<EventOwner, { color: string; soft: string }> = {
  kinga: { color: "var(--color-kinga)", soft: "var(--color-kinga-soft)" },
  david: { color: "var(--color-david)", soft: "var(--color-david-soft)" },
  both: { color: "var(--color-primary)", soft: "var(--color-primary-soft)" },
};

/* ---- Palette offered when creating a custom shopping category --- */
export const CATEGORY_PALETTE = [
  "#4e7a5e",
  "#c69a2e",
  "#b0573f",
  "#3f7f8f",
  "#8a6d4b",
  "#6a5aa8",
  "#c15b7c",
  "#5a7a8a",
  "#b07a45",
  "#66625b",
];

/* ---- Goal / idea types ------------------------------------------ */
export const GOAL_TYPES: Record<
  GoalType,
  { label: string; color: string; soft: string; ink: string }
> = {
  goal: {
    label: "Goal",
    color: "var(--color-sage)",
    soft: "var(--color-sage-soft)",
    ink: "var(--color-sage)",
  },
  plan: {
    label: "Plan",
    color: "var(--color-david)",
    soft: "var(--color-david-soft)",
    ink: "var(--color-david)",
  },
  idea: {
    label: "Idea",
    color: "var(--color-amber)",
    soft: "var(--color-amber-soft)",
    ink: "var(--color-amber)",
  },
  date: {
    label: "Date idea",
    color: "var(--color-kinga)",
    soft: "var(--color-kinga-soft)",
    ink: "var(--color-kinga)",
  },
};

/* ---- Storage buckets -------------------------------------------- */
export const PHOTO_BUCKET = "meal-photos";
export const GALLERY_BUCKET = "gallery-photos";
export const AVATAR_BUCKET = "avatars";
