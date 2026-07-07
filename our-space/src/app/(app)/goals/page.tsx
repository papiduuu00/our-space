"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Target,
  Check,
  Trash2,
  PiggyBank,
  Pencil,
  Circle,
  CheckCircle2,
} from "lucide-react";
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
import { GOAL_TYPES } from "@/lib/constants";
import { fmtDate, fmtMoney } from "@/lib/format";
import type { Goal, GoalType, SavingsGoal } from "@/lib/types";

const TYPE_ORDER: GoalType[] = ["goal", "plan", "idea", "date"];

export default function GoalsPage() {
  const [tab, setTab] = useState<"goals" | "savings">("goals");

  return (
    <div className="animate-fade-up">
      <SectionHeader
        title="Goals & savings"
        subtitle="Dream it, plan it, save for it — together."
      />

      <div className="mb-5 inline-flex rounded-xl border bg-surface p-1">
        {(
          [
            ["goals", "Goals & ideas", Target],
            ["savings", "Savings", PiggyBank],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
            style={{
              background: tab === key ? "var(--color-primary)" : "transparent",
              color: tab === key ? "#fff" : "var(--color-muted)",
            }}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {tab === "goals" ? <GoalsSection /> : <SavingsSection />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Goals & ideas                                                      */
/* ------------------------------------------------------------------ */
function GoalsSection() {
  const { rows, loading, upsertLocal, removeLocal, supabase } = useTable<Goal>(
    "goals",
    (a, b) => {
      if (a.status !== b.status) return a.status === "open" ? -1 : 1;
      return b.created_at.localeCompare(a.created_at);
    }
  );
  const { me, profileById } = useSession();
  const toast = useToast();

  const [filter, setFilter] = useState<GoalType | "all">("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);

  const visible = rows.filter((r) => filter === "all" || r.type === filter);

  async function saveGoal(draft: {
    title: string;
    detail: string | null;
    type: GoalType;
    target_date: string | null;
  }) {
    if (editing) {
      upsertLocal({ ...editing, ...draft });
      await supabase.from("goals").update(draft).eq("id", editing.id);
      toast("Updated");
    } else {
      const optimistic: Goal = {
        id: crypto.randomUUID(),
        ...draft,
        status: "open",
        created_by: me?.id ?? null,
        created_at: new Date().toISOString(),
      };
      upsertLocal(optimistic);
      const { error } = await supabase
        .from("goals")
        .insert({ id: optimistic.id, ...draft, created_by: me?.id ?? null });
      if (error) {
        removeLocal(optimistic.id);
        toast("Couldn't save", "error");
        return;
      }
      toast("Added");
    }
    setOpen(false);
  }

  async function toggle(g: Goal) {
    const status = g.status === "open" ? "done" : "open";
    upsertLocal({ ...g, status });
    await supabase.from("goals").update({ status }).eq("id", g.id);
  }

  async function del(g: Goal) {
    removeLocal(g.id);
    await supabase.from("goals").delete().eq("id", g.id);
    toast("Deleted");
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(["all", ...TYPE_ORDER] as const).map((key) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className="chip"
              style={{
                cursor: "pointer",
                padding: "0.4rem 0.85rem",
                background:
                  filter === key
                    ? key === "all"
                      ? "var(--color-primary)"
                      : GOAL_TYPES[key].color
                    : "var(--color-surface-2)",
                color: filter === key ? "#fff" : "var(--color-muted)",
              }}
            >
              {key === "all" ? "All" : GOAL_TYPES[key].label}
            </button>
          ))}
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus size={18} /> Add
        </button>
      </div>

      {loading ? (
        <PageLoader />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Target size={26} />}
          title="Nothing here yet"
          hint="Add a shared goal, a plan, an idea, or a date you'd love to do."
        />
      ) : (
        <ul className="space-y-2.5">
          {visible.map((g) => {
            const t = GOAL_TYPES[g.type];
            const done = g.status === "done";
            return (
              <li key={g.id}>
                <div className="card flex items-start gap-3 p-3.5">
                  <button
                    onClick={() => toggle(g)}
                    aria-label={done ? "Mark open" : "Mark done"}
                    className="mt-0.5 shrink-0"
                    style={{ color: done ? "var(--color-sage)" : "var(--color-line-strong)" }}
                  >
                    {done ? <CheckCircle2 size={22} /> : <Circle size={22} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="chip"
                        style={{ background: t.soft, color: t.ink }}
                      >
                        {t.label}
                      </span>
                      <p
                        className="font-semibold"
                        style={{
                          color: done ? "var(--color-faint)" : "var(--color-ink)",
                          textDecoration: done ? "line-through" : "none",
                        }}
                      >
                        {g.title}
                      </p>
                    </div>
                    {g.detail && (
                      <p className="mt-1 text-sm text-muted">{g.detail}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {g.target_date && (
                        <span className="text-xs text-faint">
                          🎯 {fmtDate(g.target_date, true)}
                        </span>
                      )}
                      <PersonBadge profile={profileById(g.created_by)} />
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <button
                      onClick={() => {
                        setEditing(g);
                        setOpen(true);
                      }}
                      aria-label="Edit"
                      className="btn-ghost grid h-8 w-8 place-items-center rounded-lg text-faint"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => del(g)}
                      aria-label="Delete"
                      className="btn-ghost grid h-8 w-8 place-items-center rounded-lg text-faint"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <GoalModal
        open={open}
        onClose={() => setOpen(false)}
        goal={editing}
        onSubmit={saveGoal}
      />
    </>
  );
}

function GoalModal({
  open,
  onClose,
  goal,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  goal: Goal | null;
  onSubmit: (d: {
    title: string;
    detail: string | null;
    type: GoalType;
    target_date: string | null;
  }) => void;
}) {
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [type, setType] = useState<GoalType>("goal");
  const [date, setDate] = useState("");

  useEffect(() => {
    if (open) {
      setTitle(goal?.title ?? "");
      setDetail(goal?.detail ?? "");
      setType(goal?.type ?? "goal");
      setDate(goal?.target_date ?? "");
    }
  }, [open, goal]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? "Edit" : "Add something"}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            disabled={!title.trim()}
            onClick={() =>
              onSubmit({
                title: title.trim(),
                detail: detail.trim() || null,
                type,
                target_date: date || null,
              })
            }
          >
            <Check size={17} /> Save
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <span className="label">Type</span>
          <div className="flex flex-wrap gap-2">
            {TYPE_ORDER.map((key) => {
              const t = GOAL_TYPES[key];
              const active = type === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setType(key)}
                  className="chip"
                  style={{
                    cursor: "pointer",
                    padding: "0.45rem 0.9rem",
                    background: active ? t.color : t.soft,
                    color: active ? "#fff" : t.ink,
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="g-title">
            Title
          </label>
          <input
            id="g-title"
            className="field"
            placeholder="Trip to Italy, buy a plant, learn to bake…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="g-detail">
            Details <span className="font-normal text-faint">(optional)</span>
          </label>
          <textarea
            id="g-detail"
            className="field"
            placeholder="Anything worth remembering…"
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="g-date">
            Target date{" "}
            <span className="font-normal text-faint">(optional)</span>
          </label>
          <input
            id="g-date"
            type="date"
            className="field"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/*  Savings                                                            */
/* ------------------------------------------------------------------ */
function SavingsSection() {
  const { rows, loading, upsertLocal, removeLocal, supabase } =
    useTable<SavingsGoal>("savings_goals", (a, b) =>
      a.created_at.localeCompare(b.created_at)
    );
  const { me } = useSession();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [fundsFor, setFundsFor] = useState<SavingsGoal | null>(null);

  async function saveGoal(d: {
    title: string;
    target_amount: number;
    currency: string;
  }) {
    if (editing) {
      upsertLocal({ ...editing, ...d });
      await supabase.from("savings_goals").update(d).eq("id", editing.id);
      toast("Updated");
    } else {
      const optimistic: SavingsGoal = {
        id: crypto.randomUUID(),
        ...d,
        saved_amount: 0,
        created_by: me?.id ?? null,
        created_at: new Date().toISOString(),
      };
      upsertLocal(optimistic);
      const { error } = await supabase.from("savings_goals").insert({
        id: optimistic.id,
        ...d,
        saved_amount: 0,
        created_by: me?.id ?? null,
      });
      if (error) {
        removeLocal(optimistic.id);
        toast("Couldn't save", "error");
        return;
      }
      toast("Savings goal added");
    }
    setOpen(false);
  }

  async function addFunds(g: SavingsGoal, amount: number) {
    const saved = Math.max(0, g.saved_amount + amount);
    upsertLocal({ ...g, saved_amount: saved });
    await supabase
      .from("savings_goals")
      .update({ saved_amount: saved })
      .eq("id", g.id);
    setFundsFor(null);
    toast(amount >= 0 ? "Added to savings" : "Adjusted");
  }

  async function del(g: SavingsGoal) {
    removeLocal(g.id);
    await supabase.from("savings_goals").delete().eq("id", g.id);
    toast("Deleted");
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus size={18} /> New savings goal
        </button>
      </div>

      {loading ? (
        <PageLoader />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<PiggyBank size={26} />}
          title="No savings goals yet"
          hint="Saving for a trip, a couch, or a rainy day? Start here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {rows.map((g) => {
            const pct = g.target_amount
              ? Math.min(100, Math.round((g.saved_amount / g.target_amount) * 100))
              : 0;
            const done = pct >= 100;
            return (
              <div key={g.id} className="card p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-ink">{g.title}</h3>
                    <p className="mt-0.5 text-sm text-muted">
                      {fmtMoney(g.saved_amount, g.currency)} of{" "}
                      {fmtMoney(g.target_amount, g.currency)}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setEditing(g);
                        setOpen(true);
                      }}
                      aria-label="Edit"
                      className="btn-ghost grid h-8 w-8 place-items-center rounded-lg text-faint"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => del(g)}
                      aria-label="Delete"
                      className="btn-ghost grid h-8 w-8 place-items-center rounded-lg text-faint"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <div
                    className="h-2.5 w-full overflow-hidden rounded-full"
                    style={{ background: "var(--color-surface-2)" }}
                  >
                    <div
                      className="h-full rounded-full transition-[width] duration-500"
                      style={{
                        width: `${pct}%`,
                        background: done
                          ? "var(--color-sage)"
                          : "var(--color-primary)",
                      }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span
                      className="text-sm font-semibold"
                      style={{
                        color: done ? "var(--color-sage)" : "var(--color-primary)",
                      }}
                    >
                      {done ? "Reached! 🎉" : `${pct}%`}
                    </span>
                    <button
                      className="btn btn-secondary px-3 py-1.5 text-sm"
                      onClick={() => setFundsFor(g)}
                    >
                      <Plus size={15} /> Add money
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SavingsModal
        open={open}
        onClose={() => setOpen(false)}
        goal={editing}
        onSubmit={saveGoal}
      />
      <AddFundsModal
        goal={fundsFor}
        onClose={() => setFundsFor(null)}
        onSubmit={addFunds}
      />
    </>
  );
}

function SavingsModal({
  open,
  onClose,
  goal,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  goal: SavingsGoal | null;
  onSubmit: (d: {
    title: string;
    target_amount: number;
    currency: string;
  }) => void;
}) {
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [currency, setCurrency] = useState("Ft");

  useEffect(() => {
    if (open) {
      setTitle(goal?.title ?? "");
      setTarget(goal ? String(goal.target_amount) : "");
      setCurrency(goal?.currency ?? "Ft");
    }
  }, [open, goal]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? "Edit savings goal" : "New savings goal"}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            disabled={!title.trim() || !target}
            onClick={() =>
              onSubmit({
                title: title.trim(),
                target_amount: Number(target) || 0,
                currency: currency.trim() || "Ft",
              })
            }
          >
            <Check size={17} /> Save
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="s-title">
            What are you saving for?
          </label>
          <input
            id="s-title"
            className="field"
            placeholder="Trip to the seaside…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-[1fr_90px] gap-3">
          <div>
            <label className="label" htmlFor="s-target">
              Target amount
            </label>
            <input
              id="s-target"
              type="number"
              inputMode="numeric"
              className="field"
              placeholder="500000"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="s-cur">
              Currency
            </label>
            <input
              id="s-cur"
              className="field"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}

function AddFundsModal({
  goal,
  onClose,
  onSubmit,
}: {
  goal: SavingsGoal | null;
  onClose: () => void;
  onSubmit: (g: SavingsGoal, amount: number) => void;
}) {
  const [amount, setAmount] = useState("");
  useEffect(() => {
    if (goal) setAmount("");
  }, [goal]);

  return (
    <Modal
      open={!!goal}
      onClose={onClose}
      size="sm"
      title="Add to savings"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            disabled={!amount}
            onClick={() => goal && onSubmit(goal, Number(amount) || 0)}
          >
            <Check size={17} /> Add
          </button>
        </>
      }
    >
      {goal && (
        <div className="space-y-3">
          <p className="text-sm text-muted">
            Adding to <span className="font-semibold text-ink">{goal.title}</span>
          </p>
          <input
            type="number"
            inputMode="numeric"
            className="field text-lg"
            placeholder={`Amount in ${goal.currency}`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
          />
          <p className="text-xs text-faint">
            Tip: use a negative number to correct a mistake.
          </p>
        </div>
      )}
    </Modal>
  );
}
