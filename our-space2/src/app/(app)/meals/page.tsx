"use client";

import { useMemo, useState } from "react";
import { Plus, ChefHat, Star, Pencil } from "lucide-react";
import { useTable } from "@/hooks/useTable";
import { useSession } from "@/hooks/useSession";
import { MealModal } from "@/components/MealModal";
import { Modal } from "@/components/Modal";
import {
  SectionHeader,
  EmptyState,
  PageLoader,
  PersonBadge,
} from "@/components/ui";
import { photoUrl } from "@/lib/storage";
import { fmtDate } from "@/lib/format";
import type { Meal, MealPhoto } from "@/lib/types";

export default function MealsPage() {
  const meals = useTable<Meal>("meals", (a, b) =>
    (b.cooked_on ?? b.created_at).localeCompare(a.cooked_on ?? a.created_at)
  );
  const photosTable = useTable<MealPhoto>("meal_photos", (a, b) =>
    a.created_at.localeCompare(b.created_at)
  );
  const { me, profileById } = useSession();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editMeal, setEditMeal] = useState<Meal | null>(null);
  const [detail, setDetail] = useState<Meal | null>(null);

  const photosByMeal = useMemo(() => {
    const map = new Map<string, MealPhoto[]>();
    for (const p of photosTable.rows) {
      const list = map.get(p.meal_id) ?? [];
      list.push(p);
      map.set(p.meal_id, list);
    }
    return map;
  }, [photosTable.rows]);

  function reloadAll() {
    meals.reload();
    photosTable.reload();
  }

  function openNew() {
    setEditMeal(null);
    setEditorOpen(true);
  }
  function openEdit(m: Meal) {
    setDetail(null);
    setEditMeal(m);
    setEditorOpen(true);
  }

  return (
    <div className="animate-fade-up">
      <SectionHeader
        title="Our cookbook"
        subtitle="Every meal we've made together."
        action={
          <button className="btn btn-primary" onClick={openNew}>
            <Plus size={18} /> Add meal
          </button>
        }
      />

      {meals.loading ? (
        <PageLoader />
      ) : meals.rows.length === 0 ? (
        <EmptyState
          icon={<ChefHat size={26} />}
          title="Your cookbook is empty"
          hint="Add the first dish you cooked together — photos and all."
          action={
            <button className="btn btn-primary" onClick={openNew}>
              <Plus size={18} /> Add your first meal
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {meals.rows.map((m) => {
            const pics = photosByMeal.get(m.id) ?? [];
            return (
              <button
                key={m.id}
                onClick={() => setDetail(m)}
                className="card group overflow-hidden text-left transition-shadow hover:shadow-md"
              >
                <div
                  className="relative aspect-[4/3] w-full overflow-hidden"
                  style={{ background: "var(--color-surface-2)" }}
                >
                  {pics[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoUrl(pics[0].path)}
                      alt={m.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-faint">
                      <ChefHat size={30} />
                    </div>
                  )}
                  {pics.length > 1 && (
                    <span className="absolute right-2 bottom-2 rounded-full bg-[rgba(30,25,20,0.6)] px-2 py-0.5 text-xs font-medium text-white">
                      {pics.length} photos
                    </span>
                  )}
                </div>
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="min-w-0 flex-1 font-semibold text-ink">
                      {m.title}
                    </h3>
                    {m.rating ? (
                      <span className="mt-0.5 shrink-0">
                        <Stars value={m.rating} size={13} />
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-muted">
                      {m.cooked_on ? fmtDate(m.cooked_on, true) : "—"}
                    </span>
                    <PersonBadge profile={profileById(m.created_by)} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Detail view */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        size="lg"
        title={detail?.title}
        footer={
          detail && (
            <button
              className="btn btn-secondary"
              onClick={() => openEdit(detail)}
            >
              <Pencil size={16} /> Edit
            </button>
          )
        }
      >
        {detail && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Stars value={detail.rating ?? 0} size={18} />
              <span className="text-sm text-muted">
                {detail.cooked_on ? fmtDate(detail.cooked_on, true) : ""}
              </span>
              <PersonBadge profile={profileById(detail.created_by)} />
            </div>

            {(photosByMeal.get(detail.id) ?? []).length > 0 && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {(photosByMeal.get(detail.id) ?? []).map((p) => (
                  <a
                    key={p.id}
                    href={photoUrl(p.path)}
                    target="_blank"
                    rel="noreferrer"
                    className="aspect-square overflow-hidden rounded-xl border"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoUrl(p.path)}
                      alt={detail.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </a>
                ))}
              </div>
            )}

            {detail.description ? (
              <div>
                <h4 className="label">Recipe &amp; notes</h4>
                <p className="whitespace-pre-wrap text-[0.95rem] leading-relaxed text-ink">
                  {detail.description}
                </p>
              </div>
            ) : (
              <p className="text-sm text-faint">No recipe notes yet.</p>
            )}
          </div>
        )}
      </Modal>

      <MealModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        meal={editMeal}
        photos={editMeal ? (photosByMeal.get(editMeal.id) ?? []) : []}
        meId={me?.id ?? null}
        onSaved={reloadAll}
        onDeleted={() => reloadAll()}
      />
    </div>
  );
}

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  if (!value) return null;
  return (
    <span className="flex shrink-0 items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          style={{
            fill: n <= value ? "var(--color-amber)" : "transparent",
            color: n <= value ? "var(--color-amber)" : "var(--color-line-strong)",
          }}
        />
      ))}
    </span>
  );
}
