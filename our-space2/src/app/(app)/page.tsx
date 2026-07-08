"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { differenceInCalendarDays, format } from "date-fns";
import {
  CalendarDays,
  ShoppingCart,
  ChefHat,
  NotebookPen,
  Images,
  Target,
  PiggyBank,
  Heart,
  ArrowRight,
  Clock,
  Sparkles,
} from "lucide-react";
import { useTable } from "@/hooks/useTable";
import { useSession } from "@/hooks/useSession";
import { useCouple } from "@/hooks/useCouple";
import { PersonBadge } from "@/components/ui";
import { photoUrl, bucketUrl } from "@/lib/storage";
import { fmtDayLabel, fmtTime, fmtMoney } from "@/lib/format";
import { EVENT_OWNERS, GALLERY_BUCKET } from "@/lib/constants";
import type {
  CalendarEvent,
  ShoppingItem,
  Meal,
  MealPhoto,
  Note,
  GalleryAlbum,
  GalleryPhoto,
  Goal,
  SavingsGoal,
} from "@/lib/types";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const { me, partner, profileById } = useSession();
  const { couple, save } = useCouple();

  const events = useTable<CalendarEvent>("events", (a, b) =>
    a.start_at.localeCompare(b.start_at)
  );
  const shopping = useTable<ShoppingItem>("shopping_items", (a, b) =>
    a.created_at.localeCompare(b.created_at)
  );
  const meals = useTable<Meal>("meals", (a, b) =>
    (b.cooked_on ?? b.created_at).localeCompare(a.cooked_on ?? a.created_at)
  );
  const photos = useTable<MealPhoto>("meal_photos", (a, b) =>
    a.created_at.localeCompare(b.created_at)
  );
  const notes = useTable<Note>("notes", (a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updated_at.localeCompare(a.updated_at);
  });
  const albums = useTable<GalleryAlbum>("gallery_albums", (a, b) =>
    b.created_at.localeCompare(a.created_at)
  );
  const galleryPhotos = useTable<GalleryPhoto>("gallery_photos", (a, b) =>
    a.created_at.localeCompare(b.created_at)
  );
  const goals = useTable<Goal>("goals", (a, b) =>
    b.created_at.localeCompare(a.created_at)
  );
  const savings = useTable<SavingsGoal>("savings_goals", (a, b) =>
    a.created_at.localeCompare(b.created_at)
  );

  const upcoming = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return events.rows
      .filter((e) => new Date(e.start_at) >= now)
      .slice(0, 3);
  }, [events.rows]);

  const toBuy = shopping.rows.filter((i) => !i.is_done).length;
  const latestMeal = meals.rows[0];
  const latestCover = latestMeal
    ? photos.rows.find((p) => p.meal_id === latestMeal.id)
    : undefined;
  const latestNote = notes.rows[0];
  const latestAlbum = albums.rows[0];
  const latestAlbumCover = latestAlbum
    ? galleryPhotos.rows.find((p) => p.album_id === latestAlbum.id)
    : undefined;
  const openGoals = goals.rows.filter((g) => g.status === "open").slice(0, 3);
  const topSaving = savings.rows[0];

  const daysTogether = couple?.anniversary
    ? differenceInCalendarDays(new Date(), new Date(couple.anniversary)) + 1
    : null;

  return (
    <div className="animate-fade-up space-y-6">
      {/* Greeting */}
      <header>
        <p className="text-sm font-medium text-muted">
          {format(new Date(), "EEEE, d MMMM")}
        </p>
        <h1 className="section-title mt-1 text-[26px] text-ink sm:text-3xl">
          {greeting()}
          {me ? `, ${me.name}` : ""} <span className="text-primary">🤍</span>
        </h1>
        {daysTogether !== null && partner && (
          <div
            className="mt-3 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium"
            style={{ background: "var(--color-primary-soft)", color: "var(--color-primary-hover)" }}
          >
            <Heart size={15} style={{ fill: "var(--color-primary)", color: "var(--color-primary)" }} />
            Day {daysTogether.toLocaleString("en-US")} with {partner.name}
          </div>
        )}
      </header>

      {/* Note of the day */}
      <LoveNote value={couple?.love_note ?? ""} onSave={(v) => save({ love_note: v })} />

      <div className="grid gap-4 md:grid-cols-2">
        {/* Coming up */}
        <Widget
          href="/calendar"
          icon={<CalendarDays size={18} />}
          title="Coming up"
          accent="var(--color-david)"
        >
          {upcoming.length === 0 ? (
            <Muted>No plans yet — add something to look forward to.</Muted>
          ) : (
            <ul className="space-y-2.5">
              {upcoming.map((e) => (
                <li key={e.id} className="flex items-center gap-2.5">
                  <span
                    className="h-8 w-1 shrink-0 rounded-full"
                    style={{
                      background:
                        EVENT_OWNERS[e.owner]?.color ?? EVENT_OWNERS.both.color,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {e.title}
                    </p>
                    <p className="text-xs text-muted">
                      {fmtDayLabel(e.start_at)}
                      {!e.all_day && (
                        <span className="inline-flex items-center gap-1">
                          {" · "}
                          <Clock size={11} className="inline" />
                          {fmtTime(e.start_at)}
                        </span>
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Widget>

        {/* Shopping */}
        <Widget
          href="/shopping"
          icon={<ShoppingCart size={18} />}
          title="Shopping list"
          accent="var(--color-sage)"
        >
          <div className="flex items-end gap-2">
            <span className="section-title text-4xl text-ink">{toBuy}</span>
            <span className="mb-1.5 text-sm text-muted">
              {toBuy === 1 ? "thing to buy" : "things to buy"}
            </span>
          </div>
          {toBuy === 0 && (
            <Muted>You&apos;re all stocked up. ✨</Muted>
          )}
        </Widget>

        {/* Latest meal */}
        <Widget
          href="/meals"
          icon={<ChefHat size={18} />}
          title="From the cookbook"
          accent="var(--color-primary)"
        >
          {latestMeal ? (
            <div className="flex items-center gap-3">
              <div
                className="h-16 w-16 shrink-0 overflow-hidden rounded-xl"
                style={{ background: "var(--color-surface-2)" }}
              >
                {latestCover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoUrl(latestCover.path)}
                    alt={latestMeal.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full place-items-center text-faint">
                    <ChefHat size={22} />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">
                  {latestMeal.title}
                </p>
                <p className="text-sm text-muted">
                  {latestMeal.cooked_on
                    ? fmtDayLabel(latestMeal.cooked_on)
                    : "Recently"}
                </p>
                <div className="mt-1">
                  <PersonBadge profile={profileById(latestMeal.created_by)} />
                </div>
              </div>
            </div>
          ) : (
            <Muted>No meals logged yet — cook something together!</Muted>
          )}
        </Widget>

        {/* Notes */}
        <Widget
          href="/notes"
          icon={<NotebookPen size={18} />}
          title="Notes"
          accent="var(--color-kinga)"
        >
          {latestNote ? (
            <div>
              {latestNote.title && (
                <p className="mb-0.5 font-semibold text-ink">
                  {latestNote.title}
                </p>
              )}
              <p className="line-clamp-3 text-sm text-muted">
                {latestNote.body}
              </p>
              <p className="mt-2 text-xs text-faint">
                {notes.rows.length} note{notes.rows.length === 1 ? "" : "s"} in all
              </p>
            </div>
          ) : (
            <Muted>Jot down a reminder or something sweet.</Muted>
          )}
        </Widget>

        {/* Gallery */}
        <Widget
          href="/gallery"
          icon={<Images size={18} />}
          title="Gallery"
          accent="var(--color-david)"
        >
          {latestAlbum ? (
            <div className="flex items-center gap-3">
              <div
                className="h-16 w-16 shrink-0 overflow-hidden rounded-xl"
                style={{ background: "var(--color-surface-2)" }}
              >
                {latestAlbumCover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={bucketUrl(GALLERY_BUCKET, latestAlbumCover.path)}
                    alt={latestAlbum.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full place-items-center text-faint">
                    <Images size={22} />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">
                  {latestAlbum.title}
                </p>
                <p className="text-sm text-muted">
                  {albums.rows.length} album{albums.rows.length === 1 ? "" : "s"}
                </p>
              </div>
            </div>
          ) : (
            <Muted>Gather your favourite photos into albums.</Muted>
          )}
        </Widget>

        {/* Goals + savings */}
        <Widget
          href="/goals"
          icon={<Target size={18} />}
          title="Goals & savings"
          accent="var(--color-amber)"
        >
          {openGoals.length === 0 && !topSaving ? (
            <Muted>Set a shared goal or start saving together.</Muted>
          ) : (
            <div className="space-y-3">
              {openGoals.length > 0 && (
                <ul className="space-y-1.5">
                  {openGoals.map((g) => (
                    <li
                      key={g.id}
                      className="flex items-center gap-2 text-sm text-ink"
                    >
                      <Sparkles size={13} style={{ color: "var(--color-amber)" }} />
                      <span className="truncate">{g.title}</span>
                    </li>
                  ))}
                </ul>
              )}
              {topSaving && (
                <div className="rounded-xl p-2.5" style={{ background: "var(--color-surface-2)" }}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-muted">
                      <PiggyBank size={13} /> {topSaving.title}
                    </span>
                    <span className="font-semibold text-ink">
                      {fmtMoney(topSaving.saved_amount, topSaving.currency)}
                    </span>
                  </div>
                  <div
                    className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                    style={{ background: "var(--color-line)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${
                          topSaving.target_amount
                            ? Math.min(
                                100,
                                Math.round(
                                  (topSaving.saved_amount /
                                    topSaving.target_amount) *
                                    100
                                )
                              )
                            : 0
                        }%`,
                        background: "var(--color-primary)",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </Widget>
      </div>
    </div>
  );
}

function Widget({
  href,
  icon,
  title,
  accent,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  accent: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="card group flex flex-col p-5 transition-shadow hover:shadow-md"
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className="grid h-8 w-8 place-items-center rounded-lg text-white"
            style={{ background: accent }}
          >
            {icon}
          </span>
          <h2 className="font-semibold text-ink">{title}</h2>
        </div>
        <ArrowRight
          size={18}
          className="text-faint transition-transform group-hover:translate-x-0.5"
        />
      </div>
      <div className="flex-1">{children}</div>
    </Link>
  );
}

function Muted({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}

function LoveNote({
  value,
  onSave,
}: {
  value: string;
  onSave: (v: string) => void;
}) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);

  return (
    <div
      className="card p-4"
      style={{
        background:
          "linear-gradient(120deg, var(--color-kinga-soft), var(--color-primary-soft))",
        borderColor: "transparent",
      }}
    >
      <div className="mb-1.5 flex items-center gap-2">
        <Heart
          size={15}
          style={{ fill: "var(--color-kinga)", color: "var(--color-kinga)" }}
        />
        <span className="text-xs font-semibold tracking-wide text-muted uppercase">
          Note of the day
        </span>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => text !== value && onSave(text)}
        placeholder="Leave a little something for each other…"
        rows={2}
        className="w-full resize-none bg-transparent text-[0.95rem] leading-relaxed text-ink outline-none placeholder:text-faint"
      />
    </div>
  );
}
