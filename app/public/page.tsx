"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { format, parseISO, startOfWeek, subWeeks } from "date-fns";
import KPICard from "@/components/KPICard";
import { CategoryChart, SdgChart, WeeklyTrendChart } from "@/components/IssueCharts";
import type { Issue } from "@/lib/types";

const PublicMap = dynamic(() => import("@/components/PublicMap"), {
  ssr: false,
});

type PublicIssue = Pick<
  Issue,
  | "id"
  | "category"
  | "priority"
  | "status"
  | "lat"
  | "lng"
  | "created_at"
  | "sla_deadline"
  | "resolved_at"
  | "sdg_goal"
  | "sdg_target"
>;

const fallbackIssues: PublicIssue[] = [];
const NOW = Date.now();
const resolvedStatuses = new Set(["resolved", "closed"]);

function isIssueResolved(issue: PublicIssue) {
  const normalizedStatus = issue.status?.trim().toLowerCase();
  if (normalizedStatus && resolvedStatuses.has(normalizedStatus)) return true;
  return Boolean(issue.resolved_at);
}

export default function PublicDashboard() {
  const [issues, setIssues] = useState<PublicIssue[]>(fallbackIssues);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const response = await fetch("/api/public/issues", { cache: "no-store" });
        const payload = (await response.json()) as { issues?: PublicIssue[]; error?: string };
        if (!response.ok) {
          throw new Error(payload.error ?? "Failed to load public issues.");
        }
        setIssues(payload.issues ?? []);
      } catch (error: unknown) {
        setIssues([]);
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to load public data."
        );
      }
      setLoading(false);
    };
    load();
  }, []);

  const metrics = useMemo(() => {
    const total = issues.length;
    const resolved = issues.filter(isIssueResolved);
    const resolvedPercent = total
      ? Math.round((resolved.length / total) * 100)
      : 0;

    const resolvedDurations = resolved
      .filter((issue) => issue.resolved_at)
      .map((issue) => {
        const start = new Date(issue.created_at).getTime();
        const end = new Date(issue.resolved_at as string).getTime();
        return Math.max(0, (end - start) / (1000 * 60 * 60 * 24));
      });

    const avgResolution = resolvedDurations.length
      ? resolvedDurations.reduce((a, b) => a + b, 0) / resolvedDurations.length
      : 0;

    const withSla = issues.filter((issue) => issue.sla_deadline);
    const breached = withSla.filter((issue) => {
      if (isIssueResolved(issue)) return false;
      return new Date(issue.sla_deadline as string).getTime() < NOW;
    });
    const slaBreachPercent = withSla.length
      ? Math.round((breached.length / withSla.length) * 100)
      : 0;

    return {
      total,
      resolvedPercent,
      avgResolution,
      slaBreachPercent,
    };
  }, [issues]);

  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    issues.forEach((issue) => {
      counts[issue.category] = (counts[issue.category] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [issues]);

  const sdgData = useMemo(() => {
    const counts: Record<string, number> = {};
    issues.forEach((issue) => {
      const key = issue.sdg_goal ? `Goal ${issue.sdg_goal}` : "Unmapped";
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [issues]);

  const weeklyData = useMemo(() => {
    const weeks = Array.from({ length: 8 }).map((_, index) =>
      startOfWeek(subWeeks(new Date(), 7 - index), { weekStartsOn: 1 })
    );
    const counts: Record<string, number> = {};
    weeks.forEach((week) => {
      counts[format(week, "MMM d")] = 0;
    });

    issues.forEach((issue) => {
      try {
        const week = startOfWeek(parseISO(issue.created_at), { weekStartsOn: 1 });
        const key = format(week, "MMM d");
        if (counts[key] !== undefined) {
          counts[key] += 1;
        }
      } catch {
        return;
      }
    });

    return Object.entries(counts).map(([week, value]) => ({ week, value }));
  }, [issues]);

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-12">
      <div>
        <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
          Public Transparency
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-100">
          City issue transparency dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          Open metrics on issue resolution, SLA compliance, and SDG impact.
        </p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-4">
        <KPICard label="Total Issues" value={metrics.total.toString()} />
        <KPICard label="Resolved" value={`${metrics.resolvedPercent}%`} />
        <KPICard
          label="Avg Resolution"
          value={`${metrics.avgResolution.toFixed(1)} days`}
        />
        <KPICard label="SLA Breaches" value={`${metrics.slaBreachPercent}%`} />
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <CategoryChart data={categoryData} />
        <SdgChart data={sdgData} />
        <WeeklyTrendChart data={weeklyData} />
      </div>

      <div className="mt-8">
        <div className="glass rounded-3xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-100">Live map</h2>
            <span className="text-xs text-slate-400">
              {loading ? "Loading data..." : `${issues.length} mapped issues`}
            </span>
          </div>
          {errorMessage ? (
            <p className="mt-3 text-xs text-rose-200">Data error: {errorMessage}</p>
          ) : null}
          {!loading && !issues.length && !errorMessage ? (
            <p className="mt-3 text-xs text-slate-400">
              No public issues yet. Submit from `Report Issue` to populate this dashboard.
            </p>
          ) : null}
          <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
            <PublicMap issues={issues} />
          </div>
        </div>
      </div>
    </div>
  );
}
