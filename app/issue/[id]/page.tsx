"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import AuthPanel from "@/components/AuthPanel";
import { PriorityBadge, StatusBadge } from "@/components/StatusBadge";
import Timeline from "@/components/Timeline";
import { supabase } from "@/lib/supabaseClient";
import type { Issue, IssueTimeline } from "@/lib/types";
import { formatDate, formatRelative, isSlaBreached } from "@/lib/utils";
import { useUser } from "@/lib/useUser";

const MapViewer = dynamic(() => import("@/components/MapViewer"), {
  ssr: false,
});

export default function IssueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useUser();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [timeline, setTimeline] = useState<IssueTimeline[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      const { data: issueData, error: issueError } = await supabase
        .from("issues")
        .select("*")
        .eq("id", id)
        .single();

      if (issueError) {
        setError(issueError.message);
        setLoading(false);
        return;
      }

      const { data: timelineData } = await supabase
        .from("issue_timeline")
        .select("*")
        .eq("issue_id", id)
        .order("created_at", { ascending: false });

      setIssue(issueData as Issue);
      setTimeline((timelineData as IssueTimeline[]) ?? []);
      setLoading(false);
    };

    load();
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="glass rounded-3xl p-6 text-sm text-slate-300">
          Loading issue details...
        </div>
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="glass rounded-3xl p-6 text-sm text-rose-200">
          {error || "Issue not found."}
        </div>
      </div>
    );
  }

  const breached = isSlaBreached(issue.sla_deadline, issue.status);

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-12">
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
              Issue Detail
            </p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-100">
              {issue.title || "Reported Issue"}
            </h1>
            <p className="mt-2 text-sm text-slate-300">{issue.description}</p>
          </div>

          <div className="glass rounded-3xl p-6">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={issue.status} />
              <PriorityBadge priority={issue.priority} />
              <span className="text-xs text-slate-400">{issue.category}</span>
              <span className="text-xs text-slate-400">
                Department: {issue.department ?? "Unassigned"}
              </span>
            </div>
            <div className="mt-4 grid gap-4 text-sm text-slate-300 md:grid-cols-2">
              <div>
                <p className="text-xs uppercase text-slate-400">Created</p>
                <p>{formatDate(issue.created_at)}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400">Updated</p>
                <p>{formatRelative(issue.updated_at)}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400">SLA deadline</p>
                <p>
                  {issue.sla_deadline ? formatDate(issue.sla_deadline) : "Not set"}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400">SLA status</p>
                <p className={breached ? "text-rose-200" : "text-emerald-200"}>
                  {issue.sla_deadline ? (breached ? "Breached" : "On track") : "-"}
                </p>
              </div>
            </div>
          </div>

          {issue.image_url && (
            <div className="overflow-hidden rounded-3xl border border-white/10">
              <img
                src={issue.image_url}
                alt="Issue"
                className="h-72 w-full object-cover"
              />
            </div>
          )}

          <div className="overflow-hidden rounded-3xl border border-white/10">
            <MapViewer position={{ lat: issue.lat, lng: issue.lng }} height={320} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-100">Timeline</h2>
            <div className="mt-3">
              <Timeline items={timeline} />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {!user && (
            <AuthPanel
              title="Sign in to view your issues"
              description="Authenticate to access your reports and updates."
            />
          )}
          <div className="glass rounded-3xl p-6 text-sm text-slate-300">
            <p className="text-slate-200">SDG alignment</p>
            <p className="mt-2 text-xs text-slate-400">
              Goal {issue.sdg_goal ?? "-"} - Target {issue.sdg_target ?? "-"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
