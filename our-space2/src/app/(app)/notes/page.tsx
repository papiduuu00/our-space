"use client";

import { useEffect, useState } from "react";
import { Plus, NotebookPen, Pin, PinOff, Trash2, Check, Pencil } from "lucide-react";
import { useTable } from "@/hooks/useTable";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/components/Toast";
import { Modal } from "@/components/Modal";
import {
  SectionHeader,
  EmptyState,
  PageLoader,
  PersonBadge,
} from "@/components/ui";
import { fmtRelative } from "@/lib/format";
import type { Note } from "@/lib/types";

function compare(a: Note, b: Note) {
  if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
  return b.updated_at.localeCompare(a.updated_at);
}

export default function NotesPage() {
  const { rows, loading, upsertLocal, removeLocal, supabase } =
    useTable<Note>("notes", compare);
  const { me, profileById } = useSession();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? "");
      setBody(editing?.body ?? "");
    }
  }, [open, editing]);

  function openNew() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(n: Note) {
    setEditing(n);
    setOpen(true);
  }

  async function save() {
    if (!body.trim() && !title.trim()) return;
    const now = new Date().toISOString();
    if (editing) {
      const updated = {
        ...editing,
        title: title.trim() || null,
        body: body.trim(),
        updated_at: now,
      };
      upsertLocal(updated);
      await supabase
        .from("notes")
        .update({ title: updated.title, body: updated.body, updated_at: now })
        .eq("id", editing.id);
    } else {
      const optimistic: Note = {
        id: crypto.randomUUID(),
        title: title.trim() || null,
        body: body.trim(),
        pinned: false,
        created_by: me?.id ?? null,
        created_at: now,
        updated_at: now,
      };
      upsertLocal(optimistic);
      const { error } = await supabase.from("notes").insert({
        id: optimistic.id,
        title: optimistic.title,
        body: optimistic.body,
        created_by: me?.id ?? null,
      });
      if (error) {
        removeLocal(optimistic.id);
        toast("Couldn't save note", "error");
        return;
      }
    }
    setOpen(false);
    toast("Note saved");
  }

  async function togglePin(n: Note) {
    upsertLocal({ ...n, pinned: !n.pinned });
    await supabase.from("notes").update({ pinned: !n.pinned }).eq("id", n.id);
  }

  async function del(n: Note) {
    removeLocal(n.id);
    await supabase.from("notes").delete().eq("id", n.id);
    toast("Note deleted");
  }

  return (
    <div className="animate-fade-up">
      <SectionHeader
        title="Notes"
        subtitle="A shared notepad for the little things."
        action={
          <button className="btn btn-primary" onClick={openNew}>
            <Plus size={18} /> New note
          </button>
        }
      />

      {loading ? (
        <PageLoader />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<NotebookPen size={26} />}
          title="No notes yet"
          hint="Jot down a reminder, a thought, or something sweet."
          action={
            <button className="btn btn-primary" onClick={openNew}>
              <Plus size={18} /> Write a note
            </button>
          }
        />
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
          {rows.map((n) => (
            <article
              key={n.id}
              className="card break-inside-avoid p-4"
              style={
                n.pinned
                  ? { borderColor: "var(--color-amber)" }
                  : undefined
              }
            >
              <div className="mb-1 flex items-start justify-between gap-2">
                {n.title ? (
                  <h3 className="font-semibold text-ink">{n.title}</h3>
                ) : (
                  <span />
                )}
                <button
                  onClick={() => togglePin(n)}
                  aria-label={n.pinned ? "Unpin" : "Pin"}
                  className="btn-ghost -mt-1 -mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                  style={n.pinned ? { color: "var(--color-amber)" } : undefined}
                >
                  {n.pinned ? <Pin size={16} /> : <PinOff size={16} />}
                </button>
              </div>
              <button
                onClick={() => openEdit(n)}
                className="block w-full text-left"
              >
                <p className="whitespace-pre-wrap text-[0.95rem] leading-relaxed text-ink">
                  {n.body}
                </p>
              </button>
              <div className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5">
                <span className="text-xs text-faint">
                  {fmtRelative(n.updated_at)}
                </span>
                <div className="flex items-center gap-1.5">
                  <PersonBadge profile={profileById(n.created_by)} />
                  <button
                    onClick={() => openEdit(n)}
                    aria-label="Edit note"
                    className="grid h-7 w-7 place-items-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => del(n)}
                    aria-label="Delete note"
                    className="grid h-7 w-7 place-items-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-danger"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit note" : "New note"}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={save}>
              <Check size={17} /> Save
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <input
            className="field"
            placeholder="Title (optional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className="field min-h-[160px]"
            placeholder="Write it down…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
