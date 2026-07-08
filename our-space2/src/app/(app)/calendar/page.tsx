"use client";

import { useMemo, useState } from "react";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isSameMonth,
  isToday,
  format,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  MapPin,
  Clock,
} from "lucide-react";
import { useTable } from "@/hooks/useTable";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/components/Toast";
import { EventModal, type EventDraft } from "@/components/EventModal";
import { SectionHeader, EmptyState } from "@/components/ui";
import { fmtDayLabel, fmtTime } from "@/lib/format";
import { EVENT_OWNERS } from "@/lib/constants";
import type { CalendarEvent, EventOwner } from "@/lib/types";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function eventColor(e: CalendarEvent) {
  return EVENT_OWNERS[e.owner]?.color ?? EVENT_OWNERS.both.color;
}

export default function CalendarPage() {
  const { rows, upsertLocal, removeLocal, supabase } = useTable<CalendarEvent>(
    "events",
    (a, b) => a.start_at.localeCompare(b.start_at)
  );
  const { me, profiles } = useSession();
  const toast = useToast();

  const [cursor, setCursor] = useState(new Date());
  const [filter, setFilter] = useState<"all" | "kinga" | "david">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [defaultDate, setDefaultDate] = useState(new Date());

  const filtered = useMemo(() => {
    if (filter === "all") return rows;
    return rows.filter((e) => e.owner === filter || e.owner === "both");
  }, [rows, filter]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of filtered) {
      const key = format(new Date(e.start_at), "yyyy-MM-dd");
      const list = map.get(key) ?? [];
      list.push(e);
      map.set(key, list);
    }
    return map;
  }, [filtered]);

  const upcoming = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return filtered.filter((e) => new Date(e.start_at) >= now).slice(0, 8);
  }, [filtered]);

  // Filter chips: All + the two people (by name).
  const filterOptions = useMemo(() => {
    const opts: { key: "all" | "kinga" | "david"; label: string; color?: string }[] =
      [{ key: "all", label: "Everyone" }];
    for (const key of ["kinga", "david"] as const) {
      const p = profiles.find((pr) => pr.color === key);
      opts.push({
        key,
        label: p?.name ?? (key === "kinga" ? "Kinga" : "Dávid"),
        color: EVENT_OWNERS[key].color,
      });
    }
    return opts;
  }, [profiles]);

  function ownerLabel(owner: EventOwner) {
    if (owner === "both") return "Both";
    return (
      profiles.find((p) => p.color === owner)?.name ??
      (owner === "kinga" ? "Kinga" : "Dávid")
    );
  }

  function openNew(date: Date) {
    setEditing(null);
    setDefaultDate(date);
    setModalOpen(true);
  }
  function openEdit(e: CalendarEvent) {
    setEditing(e);
    setModalOpen(true);
  }

  async function saveEvent(draft: EventDraft) {
    if (editing) {
      const updated = { ...editing, ...draft };
      upsertLocal(updated);
      await supabase.from("events").update(draft).eq("id", editing.id);
      toast("Event updated");
    } else {
      const optimistic: CalendarEvent = {
        id: crypto.randomUUID(),
        ...draft,
        created_by: me?.id ?? null,
        created_at: new Date().toISOString(),
      };
      upsertLocal(optimistic);
      const { error } = await supabase
        .from("events")
        .insert({ id: optimistic.id, ...draft, created_by: me?.id ?? null });
      if (error) {
        removeLocal(optimistic.id);
        toast("Couldn't save event", "error");
        return;
      }
      toast("Event added");
    }
  }

  async function deleteEvent() {
    if (!editing) return;
    removeLocal(editing.id);
    await supabase.from("events").delete().eq("id", editing.id);
    toast("Event deleted");
  }

  return (
    <div className="animate-fade-up">
      <SectionHeader
        title="Calendar"
        subtitle="Everything the two of us have coming up."
        action={
          <button className="btn btn-primary" onClick={() => openNew(new Date())}>
            <Plus size={18} /> New event
          </button>
        }
      />

      {/* Person filter */}
      <div className="mb-5 flex flex-wrap gap-1.5">
        {filterOptions.map((o) => {
          const active = filter === o.key;
          return (
            <button
              key={o.key}
              onClick={() => setFilter(o.key)}
              className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors"
              style={{
                background: active
                  ? o.color ?? "var(--color-primary)"
                  : "var(--color-surface-2)",
                color: active ? "#fff" : "var(--color-muted)",
              }}
            >
              {o.color && (
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: active ? "#fff" : o.color }}
                />
              )}
              {o.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Month grid */}
        <div className="card overflow-hidden p-3 sm:p-4">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="section-title text-lg text-ink">
              {format(cursor, "MMMM yyyy")}
            </h2>
            <div className="flex items-center gap-1">
              <button
                className="grid h-9 w-9 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2"
                onClick={() => setCursor(subMonths(cursor, 1))}
                aria-label="Previous month"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                className="btn btn-secondary px-3 py-1.5 text-sm"
                onClick={() => setCursor(new Date())}
              >
                Today
              </button>
              <button
                className="grid h-9 w-9 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2"
                onClick={() => setCursor(addMonths(cursor, 1))}
                aria-label="Next month"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border" style={{ background: "var(--color-line)" }}>
            {WEEKDAYS.map((d) => (
              <div
                key={d}
                className="py-2 text-center text-[11px] font-semibold text-faint"
                style={{ background: "var(--color-surface)" }}
              >
                {d}
              </div>
            ))}
            {days.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const events = byDay.get(key) ?? [];
              const inMonth = isSameMonth(day, cursor);
              const today = isToday(day);
              return (
                <button
                  key={key}
                  onClick={() => openNew(day)}
                  className="group relative flex min-h-[62px] flex-col p-1.5 text-left transition-colors hover:bg-surface-2 sm:min-h-[92px]"
                  style={{
                    background: inMonth
                      ? "var(--color-surface)"
                      : "var(--color-canvas)",
                  }}
                >
                  <span
                    className="mb-1 grid h-[22px] w-[22px] place-items-center rounded-full text-xs font-semibold"
                    style={{
                      background: today ? "var(--color-primary)" : "transparent",
                      color: today
                        ? "#fff"
                        : inMonth
                          ? "var(--color-muted)"
                          : "var(--color-faint)",
                    }}
                  >
                    {format(day, "d")}
                  </span>

                  {/* Desktop: chips */}
                  <span className="hidden flex-col gap-0.5 sm:flex">
                    {events.slice(0, 3).map((e) => (
                      <span
                        key={e.id}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          openEdit(e);
                        }}
                        className="flex items-center gap-1 truncate rounded-[6px] px-1.5 py-0.5 text-[10px] font-medium"
                        style={{
                          background: EVENT_OWNERS[e.owner]?.soft,
                          color: eventColor(e),
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ background: eventColor(e) }}
                        />
                        <span className="truncate">
                          {!e.all_day && fmtTime(e.start_at) + " "}
                          {e.title}
                        </span>
                      </span>
                    ))}
                    {events.length > 3 && (
                      <span className="px-1 text-[10px] font-medium text-faint">
                        +{events.length - 3} more
                      </span>
                    )}
                  </span>

                  {/* Mobile: dots */}
                  <span className="mt-auto flex flex-wrap gap-0.5 sm:hidden">
                    {events.slice(0, 4).map((e) => (
                      <span
                        key={e.id}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: eventColor(e) }}
                      />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Upcoming */}
        <div>
          <h2 className="section-title mb-3 px-1 text-lg text-ink">Upcoming</h2>
          {upcoming.length === 0 ? (
            <EmptyState
              icon={<CalendarDays size={24} />}
              title="Nothing planned yet"
              hint="Tap a day or “New event” to add your first plan."
            />
          ) : (
            <ul className="space-y-2">
              {upcoming.map((e) => (
                <li key={e.id}>
                  <button
                    onClick={() => openEdit(e)}
                    className="card flex w-full items-stretch gap-3 p-3 text-left transition-shadow hover:shadow-md"
                  >
                    <span
                      className="w-1 shrink-0 rounded-full"
                      style={{ background: eventColor(e) }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-semibold text-ink">
                          {e.title}
                        </p>
                        <span
                          className="chip shrink-0"
                          style={{
                            background: EVENT_OWNERS[e.owner]?.soft,
                            color: eventColor(e),
                          }}
                        >
                          {ownerLabel(e.owner)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm text-muted">
                        {fmtDayLabel(e.start_at)}
                        {!e.all_day && (
                          <span className="inline-flex items-center gap-1">
                            {" · "}
                            <Clock size={13} className="inline" />
                            {fmtTime(e.start_at)}
                          </span>
                        )}
                      </p>
                      {e.location && (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-sm text-faint">
                          <MapPin size={13} /> {e.location}
                        </p>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <EventModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        event={editing}
        defaultDate={defaultDate}
        onSubmit={saveEvent}
        onDelete={editing ? deleteEvent : null}
      />
    </div>
  );
}
