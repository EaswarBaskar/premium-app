"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Globe2, LockKeyhole } from "lucide-react";
import styles from "./login.module.css";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/browser";
import BrandLogo from "@/components/BrandLogo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const next = () => new URLSearchParams(window.location.search).get("next") || "/dashboard";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!isSupabaseConfigured) {
      setMessage("Supabase is not configured yet. Please configure your NEXT_PUBLIC_SUPABASE_URL and key in .env.local.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const result =
        mode === "login"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({
              email,
              password,
              options: {
                emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next())}`,
              },
            });
      if (result.error) {
        setMessage(result.error.message);
        return;
      }
      if (mode === "signup" && !result.data.session) {
        setMessage("Check your email to confirm your account, then log in.");
        return;
      }
      router.push(next());
      router.refresh();
    } catch {
      setMessage("Could not reach the sign-in service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function continueWithGoogle() {
    if (!isSupabaseConfigured) {
      setMessage("Supabase is not configured yet. Please configure your NEXT_PUBLIC_SUPABASE_URL and key in .env.local.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { error } = await createSupabaseBrowserClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next())}` },
      });
      if (error) {
        setMessage(error.message);
      }
    } catch {
      setMessage("Could not reach the sign-in service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <BrandLogo href="/" variant="login" />
        <div className={styles.icon}>
          <LockKeyhole size={18} />
        </div>
        <div className={styles.kicker}>{mode === "login" ? "HOST LOGIN" : "CREATE HOST ACCOUNT"}</div>
        <h1>
          {mode === "login" ? (
            <>
              Welcome<br />
              <em>back.</em>
            </>
          ) : (
            <>
              Make it<br />
              <em>yours.</em>
            </>
          )}
        </h1>
        <p className={styles.intro}>Sign in to manage guests, RSVPs and your invitation.</p>
        {!isSupabaseConfigured && (
          <div style={{ background: "#fbf5ea", border: "1px solid #ebd8b3", borderRadius: "12px", padding: "14px 16px", marginBottom: "18px", textAlign: "left" }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#8a662d", marginBottom: "4px" }}>
              ✨ DEMO &amp; LOCAL MODE ACTIVE
            </div>
            <div style={{ fontSize: "12px", color: "#666", lineHeight: 1.4, marginBottom: "10px" }}>
              Supabase credentials are not configured in this environment. You can enter the host dashboard immediately with demo celebration data.
            </div>
            <button
              type="button"
              onClick={() => router.push(next())}
              style={{
                width: "100%",
                padding: "10px 16px",
                background: "#8a662d",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px"
              }}
            >
              Enter Host Dashboard as Demo Host →
            </button>
          </div>
        )}
        <button type="button" className={styles.googleButton} onClick={continueWithGoogle} disabled={busy}>
          <Globe2 size={16} /> Continue with Google
        </button>
        <div className={styles.divider}>
          <span>or use email</span>
        </div>
        <form onSubmit={submit}>
          <label>
            Email address
            <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            Password
            <input
              type="password"
              minLength={6}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {message && <p className={styles.message}>{message}</p>}
          <button disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={15} />
          </button>
        </form>
        <button
          className={styles.switch}
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setMessage("");
          }}
        >
          {mode === "login" ? "New here? Create a host account" : "Already have an account? Sign in"}
        </button>
        <small className={styles.note}>
          <Check size={12} /> Your dashboard is private to your account.
        </small>
      </div>
    </main>
  );
}
