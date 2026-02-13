"use client";

import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { supabase } from "@/lib/supabaseClient";
import { useUser } from "@/lib/useUser";

export default function AuthPanel({
  title = "Sign in to continue",
  description = "Use your email and password.",
}: {
  title?: string;
  description?: string;
}) {
  const { user, loading } = useUser();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);

    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        toast.success("Welcome back!");
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              name,
            },
          },
        });
        if (error) throw error;
        toast.success("Account created. Check your email to confirm.");
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Authentication failed.";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out.");
  };

  if (loading) {
    return (
      <div className="glass rounded-2xl p-6 text-sm text-slate-300">
        Checking session...
      </div>
    );
  }

  if (user) {
    return (
      <div className="glass flex flex-col gap-3 rounded-2xl p-6">
        <div>
          <p className="text-sm text-cyan-200">Signed in</p>
          <p className="text-lg font-semibold text-slate-100">{user.email}</p>
        </div>
        <button
          onClick={signOut}
          className="w-fit rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-200"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="glass rounded-2xl p-6">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.3em] text-cyan-200">Citizen Auth</p>
        <p className="text-lg font-semibold text-slate-100">
          {mode === "signin" ? "User Login Dashboard" : "User Signup Dashboard"}
        </p>
        <p className="text-sm text-slate-400">
          {mode === "signin" ? description : "Create a citizen account to submit and track issues."}
        </p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-slate-950/60 p-1">
        <button
          type="button"
          onClick={() => setMode("signin")}
          className={`rounded-lg px-3 py-2 text-sm ${
            mode === "signin"
              ? "bg-cyan-400 font-semibold text-slate-950"
              : "text-slate-300"
          }`}
        >
          User Login
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={`rounded-lg px-3 py-2 text-sm ${
            mode === "signup"
              ? "bg-cyan-400 font-semibold text-slate-950"
              : "text-slate-300"
          }`}
        >
          User Signup
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {mode === "signup" && (
          <input
            className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2 text-sm text-slate-100"
            placeholder="Full name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        )}
        <input
          className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2 text-sm text-slate-100"
          placeholder="Email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <input
          className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2 text-sm text-slate-100"
          placeholder="Password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950"
        >
          {mode === "signin" ? "Sign in" : "Create account"}
        </button>
        <p className="text-xs text-slate-400">{title}</p>
      </div>
    </form>
  );
}
