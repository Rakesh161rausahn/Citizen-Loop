"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthPanel from "@/components/AuthPanel";
import IssueCard from "@/components/IssueCard";
import { useUser } from "@/lib/useUser";
import { supabase } from "@/lib/supabaseClient";
import type { Issue } from "@/lib/types";

export default function MyReportsPage() {
  const { user, loading } = useUser();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [fetching, setFetching] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      return;
    }
    const load = async () => {
      setFetching(true);
      setErrorMessage(null);
      const { data, error } = await supabase
        .from("issues")
        .select("*")
        .eq("reporter_id", user.id)
        .order("created_at", { ascending: false });
      if (error) {
        setIssues([]);
        setErrorMessage(error.message);
      } else {
        setIssues((data as Issue[]) ?? []);
      }
      setFetching(false);
    };
    load();
  }, [user]);

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-12">
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
              My Reports
            </p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-100">
              Track your submitted issues
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              See status updates, timelines, and SDG impact for your reports.
            </p>
          </div>

          {!user && !loading ? (
            <div className="glass rounded-3xl p-6 text-sm text-slate-300">
              Please sign in to see your reports.
            </div>
          ) : null}

          {user && (
            <div className="space-y-4">
              {errorMessage ? (
                <div className="glass rounded-3xl p-6 text-sm text-rose-200">
                  Unable to load your reports: {errorMessage}
                </div>
              ) : null}
              {fetching ? (
                <div className="glass rounded-3xl p-6 text-sm text-slate-300">
                  Loading your reports...
                </div>
              ) : issues.length ? (
                issues.map((issue) => (
                  <IssueCard key={issue.id} issue={issue} href={`/issue/${issue.id}`} />
                ))
              ) : (
                <div className="glass rounded-3xl p-6 text-sm text-slate-300">
                  <p>No reports yet.</p>
                  <Link
                    href="/report"
                    className="mt-3 inline-flex rounded-full bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950"
                  >
                    Submit your first issue
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <AuthPanel title="Citizen login" description="Access your report history." />
          <div className="glass rounded-3xl p-6 text-sm text-slate-300">
            <p className="text-slate-200">Need help?</p>
            <p className="mt-2 text-xs text-slate-400">
              Contact your city support line for urgent hazards.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
