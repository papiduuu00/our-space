"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSession } from "@/hooks/useSession";
import { useCouple } from "@/hooks/useCouple";
import { useToast } from "@/components/Toast";
import { Modal } from "@/components/Modal";
import { Avatar } from "@/components/ui";

const COLOR_OPTIONS = [
  { key: "kinga", label: "Rose", value: "var(--color-kinga)" },
  { key: "david", label: "Blue", value: "var(--color-david)" },
];

export function SettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { me, refreshProfiles } = useSession();
  const { couple, save: saveCouple } = useCouple();
  const toast = useToast();
  const router = useRouter();

  const [name, setName] = useState("");
  const [color, setColor] = useState("kinga");
  const [anniversary, setAnniversary] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(me?.name ?? "");
      setColor(me?.color ?? "kinga");
      setAnniversary(couple?.anniversary ?? "");
    }
  }, [open, me, couple]);

  async function onSave() {
    if (!me) return;
    setSaving(true);
    const supabase = createClient();
    await supabase
      .from("profiles")
      .update({ name: name.trim() || me.name, color })
      .eq("id", me.id);
    await saveCouple({ anniversary: anniversary || null });
    await refreshProfiles();
    setSaving(false);
    toast("Settings saved");
    onClose();
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Settings"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={onSave} disabled={saving}>
            <Check size={17} /> Save
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Avatar profile={me ? { ...me, name, color } : null} size={48} />
          <div>
            <p className="text-sm font-semibold text-ink">Your profile</p>
            <p className="text-xs text-muted">
              How you show up around Our Space.
            </p>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="s-name">
            Display name
          </label>
          <input
            id="s-name"
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
          />
        </div>

        <div>
          <span className="label">Your color</span>
          <div className="flex gap-2">
            {COLOR_OPTIONS.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setColor(c.key)}
                className="flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium"
                style={{
                  borderColor:
                    color === c.key
                      ? "var(--color-primary)"
                      : "var(--color-line-strong)",
                  boxShadow:
                    color === c.key ? "0 0 0 3px var(--color-primary-soft)" : "none",
                }}
              >
                <span
                  className="h-4 w-4 rounded-full"
                  style={{ background: c.value }}
                />
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t pt-5">
          <label className="label" htmlFor="s-anniv">
            Together since
          </label>
          <input
            id="s-anniv"
            type="date"
            className="field"
            value={anniversary}
            onChange={(e) => setAnniversary(e.target.value)}
          />
          <p className="mt-1.5 text-xs text-faint">
            We&apos;ll count your days together on the home page.
          </p>
        </div>

        <div className="border-t pt-5">
          <button
            onClick={signOut}
            className="btn btn-danger w-full justify-center"
          >
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </div>
    </Modal>
  );
}
