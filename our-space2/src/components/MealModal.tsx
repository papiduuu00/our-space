"use client";

import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { Check, Trash2, Star, ImagePlus, X, Loader2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import { createClient } from "@/lib/supabase/client";
import { photoUrl, fileExt } from "@/lib/storage";
import { PHOTO_BUCKET } from "@/lib/constants";
import { useToast } from "@/components/Toast";
import type { Meal, MealPhoto } from "@/lib/types";

export function MealModal({
  open,
  onClose,
  meal,
  photos,
  meId,
  onSaved,
  onDeleted,
}: {
  open: boolean;
  onClose: () => void;
  meal: Meal | null;
  photos: MealPhoto[];
  meId: string | null;
  onSaved: () => void;
  onDeleted: (id: string) => void;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [rating, setRating] = useState(0);
  const [cookedOn, setCookedOn] = useState("");
  const [description, setDescription] = useState("");
  const [existing, setExisting] = useState<MealPhoto[]>([]);
  const [removed, setRemoved] = useState<MealPhoto[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(meal?.title ?? "");
    setRating(meal?.rating ?? 0);
    setCookedOn(meal?.cooked_on ?? format(new Date(), "yyyy-MM-dd"));
    setDescription(meal?.description ?? "");
    setExisting(photos);
    setRemoved([]);
    setNewFiles([]);
  }, [open, meal, photos]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const imgs = Array.from(list).filter((f) => f.type.startsWith("image/"));
    setNewFiles((prev) => [...prev, ...imgs].slice(0, 8));
  }

  async function save() {
    if (!title.trim()) return;
    setSaving(true);
    const supabase = createClient();
    const mealId = meal?.id ?? crypto.randomUUID();

    const payload = {
      id: mealId,
      title: title.trim(),
      rating: rating || null,
      cooked_on: cookedOn || null,
      description: description.trim() || null,
      created_by: meal?.created_by ?? meId,
    };

    const { error: mealErr } = await supabase
      .from("meals")
      .upsert(payload);
    if (mealErr) {
      toast("Couldn't save the meal", "error");
      setSaving(false);
      return;
    }

    // Upload new photos
    for (const file of newFiles) {
      const path = `${mealId}/${crypto.randomUUID()}.${fileExt(file.name)}`;
      const { error: upErr } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(path, file, { upsert: true, contentType: file.type });
      if (!upErr) {
        await supabase
          .from("meal_photos")
          .insert({ meal_id: mealId, path });
      }
    }

    // Delete removed photos
    for (const p of removed) {
      await supabase.storage.from(PHOTO_BUCKET).remove([p.path]);
      await supabase.from("meal_photos").delete().eq("id", p.id);
    }

    setSaving(false);
    toast(meal ? "Meal updated" : "Meal saved");
    onSaved();
    onClose();
  }

  async function del() {
    if (!meal) return;
    const supabase = createClient();
    const paths = existing.map((p) => p.path);
    if (paths.length) await supabase.storage.from(PHOTO_BUCKET).remove(paths);
    await supabase.from("meals").delete().eq("id", meal.id);
    onDeleted(meal.id);
    toast("Meal deleted");
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={meal ? "Edit meal" : "Add a meal"}
      footer={
        <>
          {meal && (
            <button className="btn btn-danger mr-auto" onClick={del}>
              <Trash2 size={16} /> Delete
            </button>
          )}
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={save}
            disabled={saving || !title.trim()}
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Check size={17} />
            )}
            Save
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="m-title">
            What did you cook?
          </label>
          <input
            id="m-title"
            className="field"
            placeholder="Sunday carbonara, birthday cake…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="m-date">
              Cooked on
            </label>
            <input
              id="m-date"
              type="date"
              className="field"
              value={cookedOn}
              onChange={(e) => setCookedOn(e.target.value)}
            />
          </div>
          <div>
            <span className="label">How was it?</span>
            <div className="flex h-[44px] flex-wrap items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(rating === n ? 0 : n)}
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    size={24}
                    style={{
                      fill: n <= rating ? "var(--color-amber)" : "transparent",
                      color:
                        n <= rating
                          ? "var(--color-amber)"
                          : "var(--color-line-strong)",
                    }}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="m-desc">
            Recipe &amp; notes
          </label>
          <textarea
            id="m-desc"
            className="field min-h-[140px]"
            placeholder="Ingredients, steps, what we'd change next time…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <span className="label">Photos</span>
          <div className="flex flex-wrap gap-2.5">
            {existing.map((p) => (
              <Thumb
                key={p.id}
                src={photoUrl(p.path)}
                onRemove={() => {
                  setExisting((e) => e.filter((x) => x.id !== p.id));
                  setRemoved((r) => [...r, p]);
                }}
              />
            ))}
            {newFiles.map((f, i) => (
              <Thumb
                key={i}
                src={URL.createObjectURL(f)}
                onRemove={() =>
                  setNewFiles((prev) => prev.filter((_, idx) => idx !== i))
                }
              />
            ))}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="grid h-20 w-20 place-items-center rounded-xl border border-dashed text-faint transition-colors hover:bg-surface-2"
              style={{ borderColor: "var(--color-line-strong)" }}
              aria-label="Add photos"
            >
              <ImagePlus size={22} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>
          <p className="mt-1.5 text-xs text-faint">
            Add up to 8 photos of your creation.
          </p>
        </div>
      </div>
    </Modal>
  );
}

function Thumb({ src, onRemove }: { src: string; onRemove: () => void }) {
  return (
    <div className="relative h-20 w-20 overflow-hidden rounded-xl border">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-full w-full object-cover" />
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove photo"
        className="absolute top-1 right-1 grid h-6 w-6 place-items-center rounded-full bg-[rgba(30,25,20,0.6)] text-white"
      >
        <X size={13} />
      </button>
    </div>
  );
}
