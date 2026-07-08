"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Check, Camera, Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSession } from "@/hooks/useSession";
import { useCouple } from "@/hooks/useCouple";
import { useToast } from "@/components/Toast";
import { Modal } from "@/components/Modal";
import { Avatar } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AVATAR_BUCKET } from "@/lib/constants";
import { fileExt } from "@/lib/storage";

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
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [color, setColor] = useState("kinga");
  const [anniversary, setAnniversary] = useState("");
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(me?.name ?? "");
      setColor(me?.color ?? "kinga");
      setAnniversary(couple?.anniversary ?? "");
      setAvatarPath(me?.avatar_path ?? null);
    }
  }, [open, me, couple]);

  async function uploadAvatar(file: File) {
    if (!me) return;
    setUploading(true);
    const supabase = createClient();
    const path = `${me.id}/${crypto.randomUUID()}.${fileExt(file.name)}`;
    const { error } = await supabase.storage
      .from(AVATAR_BUCKET)
      .upload(path, file, { upsert: true, contentType: file.type });
    setUploading(false);
    if (error) {
      toast("Couldn't upload that photo", "error");
      return;
    }
    setAvatarPath(path);
  }

  async function onSave() {
    if (!me) return;
    setSaving(true);
    const supabase = createClient();
    await supabase
      .from("profiles")
      .update({ name: name.trim() || me.name, color, avatar_path: avatarPath })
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

  const previewProfile = me
    ? { ...me, name, color, avatar_path: avatarPath }
    : null;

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
        {/* Profile photo */}
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar profile={previewProfile} size={64} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Change profile photo"
              className="absolute -right-1 -bottom-1 grid h-7 w-7 place-items-center rounded-full border-2 text-white"
              style={{
                background: "var(--color-primary)",
                borderColor: "var(--color-surface)",
              }}
            >
              {uploading ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Camera size={13} />
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                if (e.target.files?.[0]) uploadAvatar(e.target.files[0]);
                e.target.value = "";
              }}
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">Your profile</p>
            <p className="text-xs text-muted">
              Your photo shows up wherever you appear.
            </p>
            {avatarPath && (
              <button
                type="button"
                onClick={() => setAvatarPath(null)}
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-danger"
              >
                <Trash2 size={12} /> Remove photo
              </button>
            )}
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
                className="flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium text-ink"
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

        <div className="flex items-center justify-between border-t pt-5">
          <div>
            <span className="label mb-0">Dark mode</span>
            <p className="text-xs text-faint">Switch the whole site light or dark.</p>
          </div>
          <ThemeToggle />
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
