"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setError("That email and password don't match. Try again.");
      setLoading(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-10">
      {/* soft decorative background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 50% at 20% 15%, var(--color-kinga-soft) 0%, transparent 60%), radial-gradient(55% 45% at 85% 85%, var(--color-david-soft) 0%, transparent 55%), radial-gradient(45% 40% at 80% 10%, var(--color-primary-soft) 0%, transparent 60%)",
        }}
      />

      <div className="animate-fade-up relative z-10 w-full max-w-sm">
        <div className="mb-8 text-center">
          <Monogram />
          <h1 className="section-title mt-5 text-3xl text-ink">Our Space</h1>
          <p className="mt-2 text-sm text-muted">
            A private little home for Kinga &amp; Dávid.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="card p-6"
          style={{ boxShadow: "var(--shadow-md)" }}
        >
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <div className="relative">
                <Mail
                  size={18}
                  className="absolute top-1/2 left-3 -translate-y-1/2"
                  style={{ color: "var(--color-faint)" }}
                />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="field pl-10"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <Lock
                  size={18}
                  className="absolute top-1/2 left-3 -translate-y-1/2"
                  style={{ color: "var(--color-faint)" }}
                />
                <input
                  id="password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  className="field px-10"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-label={show ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-surface-2"
                >
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg px-3 py-2 text-sm font-medium"
                style={{
                  background: "var(--color-danger-soft)",
                  color: "var(--color-danger)",
                }}
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                "Sign in"
              )}
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-faint">
          Only the two of us can get in. 🤍
        </p>
      </div>
    </main>
  );
}

function Monogram() {
  return (
    <div
      className="mx-auto grid h-16 w-16 place-items-center rounded-2xl text-white"
      style={{
        background: "var(--color-primary)",
        boxShadow: "var(--shadow-md)",
      }}
    >
      <span className="font-display text-2xl font-semibold tracking-tight">
        K&amp;D
      </span>
    </div>
  );
}
