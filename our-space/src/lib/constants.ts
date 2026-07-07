import type { GoalType } from "./types";

/* ---- Member identity colors ------------------------------------- */
export type MemberColorKey = "kinga" | "david";

export const MEMBER_COLORS: Record<
  string,
  { bg: string; soft: string; ink: string }
> = {
  kinga: {
    bg: "var(--color-kinga)",
    soft: "var(--color-kinga-soft)",
    ink: "#8f3a56",
  },
  david: {
    bg: "var(--color-david)",
    soft: "var(--color-david-soft)",
    ink: "#2c5069",
  },
};

export function memberStyle(color: string | undefined) {
  return MEMBER_COLORS[color ?? ""] ?? MEMBER_COLORS.kinga;
}

/* ---- Shopping categories ---------------------------------------- */
export const SHOPPING_CATEGORIES = [
  { key: "produce", label: "Produce", color: "#4e7a5e", soft: "#e5efe8" },
  { key: "dairy", label: "Dairy & Eggs", color: "#c69a2e", soft: "#f7edd8" },
  { key: "bakery", label: "Bakery", color: "#b07a45", soft: "#f4e9dc" },
  { key: "meat", label: "Meat & Fish", color: "#b0573f", soft: "#f6eae4" },
  { key: "frozen", label: "Frozen", color: "#3f7f8f", soft: "#e2f0f2" },
  { key: "pantry", label: "Pantry", color: "#8a6d4b", soft: "#efe7dc" },
  { key: "drinks", label: "Drinks", color: "#6a5aa8", soft: "#ece9f6" },
  { key: "household", label: "Household", color: "#5a7a8a", soft: "#e6eef1" },
  { key: "other", label: "Other", color: "#66625b", soft: "#efece7" },
] as const;

export const CATEGORY_MAP = Object.fromEntries(
  SHOPPING_CATEGORIES.map((c) => [c.key, c])
);

export function categoryMeta(key: string) {
  return CATEGORY_MAP[key] ?? SHOPPING_CATEGORIES[SHOPPING_CATEGORIES.length - 1];
}

/* ---- Goal / idea types ------------------------------------------ */
export const GOAL_TYPES: Record<
  GoalType,
  { label: string; color: string; soft: string; ink: string }
> = {
  goal: { label: "Goal", color: "var(--color-sage)", soft: "var(--color-sage-soft)", ink: "#375841" },
  plan: { label: "Plan", color: "var(--color-david)", soft: "var(--color-david-soft)", ink: "#2c5069" },
  idea: { label: "Idea", color: "var(--color-amber)", soft: "var(--color-amber-soft)", ink: "#7d5a12" },
  date: { label: "Date idea", color: "var(--color-kinga)", soft: "var(--color-kinga-soft)", ink: "#8f3a56" },
};

/* ---- Event accent colors ---------------------------------------- */
export const EVENT_COLORS = [
  { key: "terracotta", value: "#b0573f" },
  { key: "rose", value: "#c15b7c" },
  { key: "blue", value: "#3f6f8f" },
  { key: "sage", value: "#4e7a5e" },
  { key: "amber", value: "#b7852e" },
  { key: "plum", value: "#6a5aa8" },
] as const;

export const PHOTO_BUCKET = "meal-photos";
