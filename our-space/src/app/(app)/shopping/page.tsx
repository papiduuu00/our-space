"use client";

import { useMemo, useState } from "react";
import { Plus, ShoppingCart, Check, Trash2 } from "lucide-react";
import { useTable } from "@/hooks/useTable";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/components/Toast";
import {
  SectionHeader,
  EmptyState,
  PageLoader,
  PersonBadge,
} from "@/components/ui";
import { SHOPPING_CATEGORIES, categoryMeta } from "@/lib/constants";
import type { ShoppingItem } from "@/lib/types";

const catIndex = Object.fromEntries(
  SHOPPING_CATEGORIES.map((c, i) => [c.key, i])
);

function compare(a: ShoppingItem, b: ShoppingItem) {
  if (a.is_done !== b.is_done) return a.is_done ? 1 : -1;
  const ci = (catIndex[a.category] ?? 99) - (catIndex[b.category] ?? 99);
  if (ci !== 0) return ci;
  return a.created_at.localeCompare(b.created_at);
}

type Filter = "todo" | "all" | "done";

export default function ShoppingPage() {
  const { rows, loading, upsertLocal, removeLocal, supabase } =
    useTable<ShoppingItem>("shopping_items", compare);
  const { me, profileById } = useSession();
  const toast = useToast();

  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(SHOPPING_CATEGORIES[0].key);
  const [qty, setQty] = useState("");
  const [filter, setFilter] = useState<Filter>("todo");

  const visible = rows.filter((r) =>
    filter === "all" ? true : filter === "done" ? r.is_done : !r.is_done
  );

  const grouped = useMemo(() => {
    const map = new Map<string, ShoppingItem[]>();
    for (const item of visible) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return [...map.entries()].sort(
      (a, b) => (catIndex[a[0]] ?? 99) - (catIndex[b[0]] ?? 99)
    );
  }, [visible]);

  const doneCount = rows.filter((r) => r.is_done).length;
  const todoCount = rows.length - doneCount;

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const optimistic: ShoppingItem = {
      id: crypto.randomUUID(),
      name: trimmed,
      category,
      quantity: qty.trim() || null,
      is_done: false,
      created_by: me?.id ?? null,
      created_at: new Date().toISOString(),
    };
    upsertLocal(optimistic);
    setName("");
    setQty("");
    const { error } = await supabase.from("shopping_items").insert({
      id: optimistic.id,
      name: optimistic.name,
      category: optimistic.category,
      quantity: optimistic.quantity,
      created_by: me?.id ?? null,
    });
    if (error) {
      removeLocal(optimistic.id);
      toast("Couldn't add that item", "error");
    }
  }

  async function toggle(item: ShoppingItem) {
    upsertLocal({ ...item, is_done: !item.is_done });
    await supabase
      .from("shopping_items")
      .update({ is_done: !item.is_done })
      .eq("id", item.id);
  }

  async function remove(item: ShoppingItem) {
    removeLocal(item.id);
    await supabase.from("shopping_items").delete().eq("id", item.id);
  }

  async function clearBought() {
    const ids = rows.filter((r) => r.is_done).map((r) => r.id);
    ids.forEach(removeLocal);
    await supabase.from("shopping_items").delete().in("id", ids);
    toast(`Cleared ${ids.length} item${ids.length === 1 ? "" : "s"}`);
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
        className="card mb-5 flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center"
      >
        <input
          className="field sm:flex-1"
          placeholder="Add an item…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="Item name"
        />
        <div className="flex gap-2.5">
          <input
            className="field w-24"
            placeholder="Qty"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            aria-label="Quantity"
          />
          <select
            className="field w-40"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Category"
          >
            {SHOPPING_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary shrink-0">
            <Plus size={18} />
            <span className="hidden sm:inline">Add</span>
          </button>
        </div>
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

      {loading ? (
        <PageLoader />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart size={26} />}
          title={filter === "done" ? "Basket is empty" : "List is clear"}
          hint="Add the first thing you need from the shop above."
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(([cat, items]) => {
            const meta = categoryMeta(cat);
            return (
              <section key={cat}>
                <div className="mb-2 flex items-center gap-2 px-1">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: meta.color }}
                  />
                  <h2 className="text-sm font-semibold text-ink">
                    {meta.label}
                  </h2>
                  <span className="text-xs text-faint">{items.length}</span>
                </div>
                <ul className="card divide-y overflow-hidden">
                  {items.map((item) => (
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
                            ? meta.color
                            : "var(--color-line-strong)",
                          background: item.is_done ? meta.color : "transparent",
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
                        className="btn-ghost grid h-8 w-8 place-items-center rounded-lg text-faint"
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
    </div>
  );
}
