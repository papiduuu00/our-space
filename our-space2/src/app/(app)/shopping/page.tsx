"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, ShoppingCart, Check, Trash2, Tag } from "lucide-react";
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
import { CATEGORY_PALETTE } from "@/lib/constants";
import type { ShoppingItem, ShoppingCategory } from "@/lib/types";

const UNCATEGORISED = "__none__";

type Filter = "todo" | "all" | "done";

export default function ShoppingPage() {
  const items = useTable<ShoppingItem>("shopping_items", () => 0);
  const cats = useTable<ShoppingCategory>("shopping_categories", (a, b) =>
    a.name.localeCompare(b.name)
  );
  const { me, profileById } = useSession();
  const toast = useToast();

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [qty, setQty] = useState("");
  const [filter, setFilter] = useState<Filter>("todo");
  const [catModalOpen, setCatModalOpen] = useState(false);

  const catById = useMemo(
    () => new Map(cats.rows.map((c) => [c.id, c])),
    [cats.rows]
  );

  const visible = items.rows.filter((r) =>
    filter === "all" ? true : filter === "done" ? r.is_done : !r.is_done
  );

  // Group by category, ordered by category name; uncategorised last.
  const grouped = useMemo(() => {
    const map = new Map<string, ShoppingItem[]>();
    for (const item of visible) {
      const key = item.category_id ?? UNCATEGORISED;
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => {
        if (a.is_done !== b.is_done) return a.is_done ? 1 : -1;
        return a.created_at.localeCompare(b.created_at);
      });
    }
    return [...map.entries()].sort((a, b) => {
      if (a[0] === UNCATEGORISED) return 1;
      if (b[0] === UNCATEGORISED) return -1;
      return (catById.get(a[0])?.name ?? "").localeCompare(
        catById.get(b[0])?.name ?? ""
      );
    });
  }, [visible, catById]);

  const doneCount = items.rows.filter((r) => r.is_done).length;
  const todoCount = items.rows.length - doneCount;

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const optimistic: ShoppingItem = {
      id: crypto.randomUUID(),
      name: trimmed,
      category_id: categoryId || null,
      quantity: qty.trim() || null,
      is_done: false,
      created_by: me?.id ?? null,
      created_at: new Date().toISOString(),
    };
    items.upsertLocal(optimistic);
    setName("");
    setQty("");
    const { error } = await items.supabase.from("shopping_items").insert({
      id: optimistic.id,
      name: optimistic.name,
      category_id: optimistic.category_id,
      quantity: optimistic.quantity,
      created_by: me?.id ?? null,
    });
    if (error) {
      items.removeLocal(optimistic.id);
      toast("Couldn't add that item", "error");
    }
  }

  async function toggle(item: ShoppingItem) {
    items.upsertLocal({ ...item, is_done: !item.is_done });
    await items.supabase
      .from("shopping_items")
      .update({ is_done: !item.is_done })
      .eq("id", item.id);
  }

  async function remove(item: ShoppingItem) {
    items.removeLocal(item.id);
    await items.supabase.from("shopping_items").delete().eq("id", item.id);
  }

  async function clearBought() {
    const ids = items.rows.filter((r) => r.is_done).map((r) => r.id);
    ids.forEach(items.removeLocal);
    await items.supabase.from("shopping_items").delete().in("id", ids);
    toast(`Cleared ${ids.length} item${ids.length === 1 ? "" : "s"}`);
  }

  async function createCategory(catName: string, color: string) {
    const optimistic: ShoppingCategory = {
      id: crypto.randomUUID(),
      name: catName,
      color,
      created_by: me?.id ?? null,
      created_at: new Date().toISOString(),
    };
    cats.upsertLocal(optimistic);
    setCategoryId(optimistic.id);
    setCatModalOpen(false);
    const { error } = await cats.supabase.from("shopping_categories").insert({
      id: optimistic.id,
      name: optimistic.name,
      color: optimistic.color,
      created_by: me?.id ?? null,
    });
    if (error) {
      cats.removeLocal(optimistic.id);
      toast("Couldn't add category", "error");
    } else {
      toast("Category added");
    }
  }

  async function deleteCategory(cat: ShoppingCategory) {
    cats.removeLocal(cat.id);
    // Items keep existing; the DB sets their category_id to null.
    await cats.supabase.from("shopping_categories").delete().eq("id", cat.id);
    if (categoryId === cat.id) setCategoryId("");
    toast("Category removed");
  }

  return (
    <div className="animate-fade-up">
      <SectionHeader
        title="Shopping list"
        subtitle={
          todoCount > 0
            ? `${todoCount} to buy${doneCount ? ` · ${doneCount} in the basket` : ""}`
            : "Nothing left to buy — nice."
        }
      />

      {/* Quick add */}
      <form
        onSubmit={addItem}
        className="card mb-5 flex flex-wrap items-center gap-2.5 p-3"
      >
        <input
          className="field min-w-[180px] flex-1"
          placeholder="Add an item…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="Item name"
        />
        <input
          className="field w-20"
          placeholder="Qty"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          aria-label="Quantity"
        />
        <select
          className="field w-full sm:w-44"
          value={categoryId}
          onChange={(e) => {
            if (e.target.value === "__new__") setCatModalOpen(true);
            else setCategoryId(e.target.value);
          }}
          aria-label="Category"
        >
          <option value="">Uncategorised</option>
          {cats.rows.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
          <option value="__new__">＋ New category…</option>
        </select>
        <button type="submit" className="btn btn-primary shrink-0">
          <Plus size={18} />
          <span className="hidden sm:inline">Add</span>
        </button>
      </form>

      {/* Filters */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(
            [
              ["todo", "To buy"],
              ["all", "All"],
              ["done", "Basket"],
            ] as [Filter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className="chip"
              style={{
                background:
                  filter === key
                    ? "var(--color-primary)"
                    : "var(--color-surface-2)",
                color: filter === key ? "#fff" : "var(--color-muted)",
                cursor: "pointer",
                padding: "0.4rem 0.85rem",
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {doneCount > 0 && (
          <button onClick={clearBought} className="btn btn-ghost text-sm">
            <Trash2 size={16} /> Clear basket
          </button>
        )}
      </div>

      {items.loading ? (
        <PageLoader />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart size={26} />}
          title={filter === "done" ? "Basket is empty" : "List is clear"}
          hint="Add the first thing you need from the shop above."
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(([catKey, list]) => {
            const cat = catById.get(catKey);
            const color = cat?.color ?? "var(--color-faint)";
            return (
              <section key={catKey}>
                <div className="mb-2 flex items-center gap-2 px-1">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: color }}
                  />
                  <h2 className="text-sm font-semibold text-ink">
                    {cat?.name ?? "Uncategorised"}
                  </h2>
                  <span className="text-xs text-faint">{list.length}</span>
                  {cat && (
                    <button
                      onClick={() => deleteCategory(cat)}
                      aria-label={`Delete ${cat.name} category`}
                      className="ml-1 text-faint transition-colors hover:text-danger"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <ul className="card divide-y overflow-hidden">
                  {list.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 px-3.5 py-3"
                    >
                      <button
                        onClick={() => toggle(item)}
                        aria-label={item.is_done ? "Mark to buy" : "Mark bought"}
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-md border transition-colors"
                        style={{
                          borderColor: item.is_done
                            ? color
                            : "var(--color-line-strong)",
                          background: item.is_done ? color : "transparent",
                        }}
                      >
                        {item.is_done && <Check size={15} color="#fff" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className="truncate font-medium"
                          style={{
                            color: item.is_done
                              ? "var(--color-faint)"
                              : "var(--color-ink)",
                            textDecoration: item.is_done
                              ? "line-through"
                              : "none",
                          }}
                        >
                          {item.name}
                          {item.quantity && (
                            <span className="ml-2 text-sm font-normal text-muted">
                              ×{item.quantity}
                            </span>
                          )}
                        </p>
                      </div>
                      <PersonBadge profile={profileById(item.created_by)} />
                      <button
                        onClick={() => remove(item)}
                        aria-label="Remove"
                        className="grid h-8 w-8 place-items-center rounded-lg text-faint transition-colors hover:bg-surface-2"
                      >
                        <Trash2 size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <CategoryModal
        open={catModalOpen}
        onClose={() => {
          setCatModalOpen(false);
          if (categoryId === "__new__") setCategoryId("");
        }}
        onCreate={createCategory}
      />
    </div>
  );
}

function CategoryModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, color: string) => void;
}) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(CATEGORY_PALETTE[0]);

  useEffect(() => {
    if (open) {
      setName("");
      setColor(
        CATEGORY_PALETTE[Math.floor(Math.random() * CATEGORY_PALETTE.length)]
      );
    }
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="New category"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            disabled={!name.trim()}
            onClick={() => onCreate(name.trim(), color)}
          >
            <Check size={17} /> Add
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="cat-name">
            Name
          </label>
          <div className="relative">
            <Tag
              size={16}
              className="absolute top-1/2 left-3 -translate-y-1/2"
              style={{ color: "var(--color-faint)" }}
            />
            <input
              id="cat-name"
              className="field pl-9"
              placeholder="Snacks, Baby, Pharmacy…"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </div>
        <div>
          <span className="label">Colour</span>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`colour ${c}`}
                onClick={() => setColor(c)}
                className="h-8 w-8 rounded-full transition-transform"
                style={{
                  background: c,
                  transform: color === c ? "scale(1.15)" : "scale(1)",
                  boxShadow:
                    color === c
                      ? "0 0 0 3px var(--color-canvas), 0 0 0 5px " + c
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
