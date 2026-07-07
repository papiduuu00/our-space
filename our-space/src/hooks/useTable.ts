"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Row = { id: string };

/**
 * Loads a table once, then keeps it in sync in real time so both partners see
 * each other's changes live. `compare` controls display order.
 */
export function useTable<T extends Row>(
  table: string,
  compare: (a: T, b: T) => number
) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = useMemo(() => createClient(), []);
  const compareRef = useRef(compare);
  useEffect(() => {
    compareRef.current = compare;
  });

  const sort = useCallback(
    (arr: T[]) => [...arr].sort(compareRef.current),
    []
  );

  const load = useCallback(async () => {
    const { data } = await supabase.from(table).select("*");
    setRows(sort((data ?? []) as T[]));
    setLoading(false);
  }, [supabase, table, sort]);

  useEffect(() => {
    load();
    const channel = supabase
      .channel(`${table}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        (payload) => {
          setRows((prev) => {
            if (payload.eventType === "DELETE") {
              return prev.filter((r) => r.id !== (payload.old as Row).id);
            }
            const next = payload.new as T;
            const without = prev.filter((r) => r.id !== next.id);
            return sort([...without, next]);
          });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, table, load, sort]);

  /** Optimistically merge a row locally (realtime will reconcile). */
  const upsertLocal = useCallback(
    (row: T) =>
      setRows((prev) => sort([...prev.filter((r) => r.id !== row.id), row])),
    [sort]
  );

  const removeLocal = useCallback(
    (id: string) => setRows((prev) => prev.filter((r) => r.id !== id)),
    []
  );

  return { rows, loading, reload: load, upsertLocal, removeLocal, supabase };
}
