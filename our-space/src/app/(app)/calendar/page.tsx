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
import { SectionHeader, EmptyState, PersonBadge } from "@/components/ui";
import { fmtDayLabel, fmtTime } from "@/lib/format";
import { EVENT_COLORS } from "@/lib/constants";
import type { CalendarEvent } from "@/lib/types";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CalendarPage() {
  const { rows, upsertLocal, removeLocal, supabase } = useTable<CalendarEvent>(
    "events",
    (a, b) => a.start_at.localeCompare(b.start_at)
  );
  const { me, profileById } = useSession();
  const toast = useToast();

  const [cursor, setCursor] = useState(new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [defaultDate, setDefaultDate] = useState(new Date());

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of rows) {
      const key = format(new Date(e.start_at), "yyyy-MM-dd");
      const list = map.get(key) ?? [];
      list.push(e);
      map.set(key, list);
    }
    return map;
  }, [rows]);

  const upcoming = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return rows
      .filter((e) => new Date(e.start_at) >= now)
      .slice(0, 8);
  }, [rows]);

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

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Month grid */}
        <div className="card overflow-hidden p-3 sm:p-4">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="section-title text-lg text-ink">
              {format(cursor, "MMMM yyyy")}
            </h2>
            <div className="flex items-center gap-1">
              <button
                className="btn-ghost grid h-9 w-9 place-items-center rounded-lg"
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
                className="btn-ghost grid h-9 w-9 place-items-center rounded-lg"
                onClick={() => setCursor(addMonths(cursor, 1))}
                aria-label="Next month"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {WEEKDAYS.map((d) => (
              <div
                key={d}
                className="pb-1 text-center text-[11px] font-semibold text-faint"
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
                  className="group relative flex min-h-[64px] flex-col rounded-xl border p-1.5 text-left transition-colors sm:min-h-[86px]"
                  style={{
                    borderColor: today
                      ? "var(--color-primary)"
                      : "var(--color-line)",
                    background: today
                      ? "var(--color-primary-soft)"
                      : inMonth
                        ? "var(--color-surface)"
                        : "var(--color-surface-2)",
                    opacity: inMonth ? 1 : 0.55,
                  }}
                >
                  <span
                    className="mb-1 text-xs font-semibold"
                    style={{
                      color: today
                        ? "var(--color-primary-hover)"
                        : "var(--color-muted)",
                    }}
                  >
                    {format(day, "d")}
                  </span>

                  {/* Desktop: chips */}
                  <span className="hidden flex-col gap-0.5 sm:flex">
                    {events.slice(0, 2).map((e) => (
                      <span
                        key={e.id}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          openEdit(e);
                        }}
                        className="truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium text-white"
                        style={{ background: e.color ?? EVENT_COLORS[0].value }}
                      >
                        {!e.all_day && fmtTime(e.start_at) + " "}
                        {e.title}
                      </span>
                    ))}
                    {events.length > 2 && (
                      <span className="px-1 text-[10px] font-medium text-faint">
                        +{events.length - 2} more
                      </span>
                    )}
                  </span>

                  {/* Mobile: dots */}
                  <span className="mt-auto flex flex-wrap gap-0.5 sm:hidden">
                    {events.slice(0, 4).map((e) => (
                      <span
                        key={e.id}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: e.color ?? EVENT_COLORS[0].value }}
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
                      style={{ background: e.color ?? EVENT_COLORS[0].value }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-semibold text-ink">
                          {e.title}
                        </p>
                        <PersonBadge profile={profileById(e.created_by)} />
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
