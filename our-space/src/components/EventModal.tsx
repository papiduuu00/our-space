"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Trash2, Check, MapPin } from "lucide-react";
import { Modal } from "@/components/Modal";
import { EVENT_COLORS } from "@/lib/constants";
import type { CalendarEvent } from "@/lib/types";

export type EventDraft = {
  title: string;
  description: string | null;
  location: string | null;
  start_at: string;
  end_at: string | null;
  all_day: boolean;
  color: string;
};

export function EventModal({
  open,
  onClose,
  event,
  defaultDate,
  onSubmit,
  onDelete,
}: {
  open: boolean;
  onClose: () => void;
  event: CalendarEvent | null;
  defaultDate: Date;
  onSubmit: (draft: EventDraft) => Promise<void>;
  onDelete: (() => Promise<void>) | null;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [start, setStart] = useState("18:00");
  const [end, setEnd] = useState("");
  const [allDay, setAllDay] = useState(false);
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<string>(EVENT_COLORS[0].value);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (event) {
      const s = new Date(event.start_at);
      setTitle(event.title);
      setDate(format(s, "yyyy-MM-dd"));
      setStart(format(s, "HH:mm"));
      setEnd(event.end_at ? format(new Date(event.end_at), "HH:mm") : "");
      setAllDay(event.all_day);
      setLocation(event.location ?? "");
      setDescription(event.description ?? "");
      setColor(event.color ?? EVENT_COLORS[0].value);
    } else {
      setTitle("");
      setDate(format(defaultDate, "yyyy-MM-dd"));
      setStart("18:00");
      setEnd("");
      setAllDay(false);
      setLocation("");
      setDescription("");
      setColor(EVENT_COLORS[0].value);
    }
  }, [open, event, defaultDate]);

  async function submit() {
    if (!title.trim() || !date) return;
    setSaving(true);
    const startISO = new Date(
      `${date}T${allDay ? "00:00" : start}`
    ).toISOString();
    const endISO =
      !allDay && end ? new Date(`${date}T${end}`).toISOString() : null;
    await onSubmit({
      title: title.trim(),
      description: description.trim() || null,
      location: location.trim() || null,
      start_at: startISO,
      end_at: endISO,
      all_day: allDay,
      color,
    });
    setSaving(false);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={event ? "Edit event" : "New event"}
      footer={
        <>
          {onDelete && (
            <button
              className="btn btn-danger mr-auto"
              onClick={async () => {
                await onDelete();
                onClose();
              }}
            >
              <Trash2 size={16} /> Delete
            </button>
          )}
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={submit}
            disabled={saving || !title.trim()}
          >
            <Check size={17} /> Save
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="e-title">
            What&apos;s happening?
          </label>
          <input
            id="e-title"
            className="field"
            placeholder="Dinner date, doctor, movie night…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 sm:col-span-1">
            <label className="label" htmlFor="e-date">
              Date
            </label>
            <input
              id="e-date"
              type="date"
              className="field"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          {!allDay && (
            <div className="grid grid-cols-2 gap-2 sm:col-span-1">
              <div>
                <label className="label" htmlFor="e-start">
                  From
                </label>
                <input
                  id="e-start"
                  type="time"
                  className="field"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="e-end">
                  To
                </label>
                <input
                  id="e-end"
                  type="time"
                  className="field"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
          <input
            type="checkbox"
            checked={allDay}
            onChange={(e) => setAllDay(e.target.checked)}
            className="h-4 w-4 accent-[var(--color-primary)]"
          />
          All day
        </label>

        <div>
          <label className="label" htmlFor="e-loc">
            Location <span className="font-normal text-faint">(optional)</span>
          </label>
          <div className="relative">
            <MapPin
              size={17}
              className="absolute top-1/2 left-3 -translate-y-1/2"
              style={{ color: "var(--color-faint)" }}
            />
            <input
              id="e-loc"
              className="field pl-9"
              placeholder="Where?"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="e-desc">
            Notes <span className="font-normal text-faint">(optional)</span>
          </label>
          <textarea
            id="e-desc"
            className="field"
            placeholder="Anything to remember…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <span className="label">Color</span>
          <div className="flex gap-2">
            {EVENT_COLORS.map((c) => (
              <button
                key={c.key}
                type="button"
                aria-label={c.key}
                onClick={() => setColor(c.value)}
                className="h-8 w-8 rounded-full transition-transform"
                style={{
                  background: c.value,
                  transform: color === c.value ? "scale(1.15)" : "scale(1)",
                  boxShadow:
                    color === c.value
                      ? "0 0 0 3px var(--color-canvas), 0 0 0 5px " + c.value
                      : "none",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
