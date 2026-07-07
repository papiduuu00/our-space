"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type Couple = {
  id: number;
  anniversary: string | null;
  love_note: string | null;
};

/** Shared single-row settings for the couple (anniversary, note of the day). */
export function useCouple() {
  const [couple, setCouple] = useState<Couple | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = useMemo(() => createClient(), []);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("couple")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    setCouple((data as Couple) ?? { id: 1, anniversary: null, love_note: null });
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
    const channel = supabase
      .channel(`couple-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "couple" },
        () => load()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, load]);

  const save = useCallback(
    async (patch: Partial<Omit<Couple, "id">>) => {
      setCouple((c) => (c ? { ...c, ...patch } : c));
      await supabase.from("couple").upsert({ id: 1, ...patch });
    },
    [supabase]
  );

  return { couple, loading, save };
}
