"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

type SessionValue = {
  user: User | null;
  me: Profile | null;
  profiles: Profile[];
  profileById: (id: string | null | undefined) => Profile | null;
  partner: Profile | null;
  refreshProfiles: () => Promise<void>;
};

const SessionCtx = createContext<SessionValue | null>(null);

export function useSession() {
  const ctx = useContext(SessionCtx);
  if (!ctx) throw new Error("useSession must be used inside <SessionProvider>");
  return ctx;
}

export function SessionProvider({
  user,
  children,
}: {
  user: User | null;
  children: React.ReactNode;
}) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const supabase = useMemo(() => createClient(), []);

  const refreshProfiles = useCallback(async () => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: true });
    if (data) setProfiles(data as Profile[]);
  }, [supabase]);

  useEffect(() => {
    refreshProfiles();
    const channel = supabase
      .channel(`profiles-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => refreshProfiles()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, refreshProfiles]);

  const value = useMemo<SessionValue>(() => {
    const me = profiles.find((p) => p.id === user?.id) ?? null;
    const partner = profiles.find((p) => p.id !== user?.id) ?? null;
    return {
      user,
      me,
      profiles,
      partner,
      profileById: (id) => profiles.find((p) => p.id === id) ?? null,
      refreshProfiles,
    };
  }, [profiles, user, refreshProfiles]);

  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}
