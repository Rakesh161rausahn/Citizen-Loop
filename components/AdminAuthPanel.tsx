"use client";

import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { supabase } from "@/lib/supabaseClient";
import { useUser } from "@/lib/useUser";
import type { Profile } from "@/lib/types";

export default function AdminAuthPanel() {
  const { user, loading } = useUser();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }

    const loadProfile = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      const loadedProfile = (data as Profile) ?? null;
      setProfile(loadedProfile);
      setDisplayName(loadedProfile?.name ?? "");
    };

    loadProfile();
  }, [user]);

  const signOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out.");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);

    try {
      await supabase.auth.signOut();
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError || !signInData.user) {
        throw signInError ?? new Error("Invalid admin credentials.");
      }

      const { data: roleData, error: roleError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", signInData.user.id)
        .single();

      if (roleError || roleData?.role !== "admin") {
        await supabase.auth.signOut();
        throw new Error("This account is not an admin.");
      }

      toast.success("Admin login successful.");
      setEmail("");
      setPassword("");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Admin login failed.";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  const saveDisplayName = async () => {
    if (!user) return;
    const trimmed = displayName.trim();
    setSavingName(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ name: trimmed || null })
        .eq("id", user.id);
      if (error) throw error;
      setProfile((prev) => (prev ? { ...prev, name: trimmed || null } : prev));
      toast.success("Admin name updated.");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to update name.";
      toast.error(message);
    } finally {
      setSavingName(false);
    }
  };

  if (loading) {
    return (
      <div className="glass rounded-2xl p-6 text-sm text-slate-300">
        Checking session...
      </div>
    );
  }

  if (user && profile?.role === "admin") {
    return (
      <div className="glass flex flex-col gap-3 rounded-2xl p-6">
        <div>
          <p className="text-sm text-cyan-200">Admin signed in</p>
          <p className="text-lg font-semibold text-slate-100">{profile.name ?? "Admin"}</p>
          <p className="text-xs text-slate-400">{user.email}</p>
        </div>
        <div className="space-y-2">
          <input
            className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100"
            placeholder="Display name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
          <button
            type="button"
            onClick={saveDisplayName}
            disabled={savingName}
            className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-200 disabled:opacity-60"
          >
            {savingName ? "Saving..." : "Update name"}
          </button>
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
        <p className="text-xs uppercase tracking-[0.3em] text-cyan-200">Admin Access</p>
        <p className="text-lg font-semibold text-slate-100">Admin Login Dashboard</p>
        <p className="text-sm text-slate-400">Sign in with an account that has role = admin.</p>
      </div>
      <div className="mt-4 space-y-3">
        <input
          className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2 text-sm text-slate-100"
          placeholder="Admin email"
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
      <div className="mt-4 flex items-center justify-between">
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950"
        >
          {busy ? "Signing in..." : "Admin login"}
        </button>
      </div>
      <p className="mt-2 text-xs text-slate-500">Create user first, then set role to admin in `profiles`.</p>
    </form>
  );
}
