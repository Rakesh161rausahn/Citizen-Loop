"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import AdminAuthPanel from "@/components/AdminAuthPanel";
import { PriorityBadge, StatusBadge } from "@/components/StatusBadge";
import { categories, departments, priorities, sdgMapping, statuses } from "@/lib/constants";
import { apiFetch } from "@/lib/apiClient";
import { isAdmin } from "@/lib/roles";
import { supabase } from "@/lib/supabaseClient";
import type { Issue, Profile } from "@/lib/types";
import { formatDate, isSlaBreached } from "@/lib/utils";
import { useUser } from "@/lib/useUser";

type IssueDraft = {
  status: string;
  department: string;
  sla_deadline: string;
  sdg_goal: string;
  sdg_target: string;
};

type AdminMetrics = {
  total: number;
  resolvedPercent: number;
  avgResolutionHours: number;
  slaBreachPercent: number;
  sdgCounts: Record<string, number>;
};

const defaultMetrics: AdminMetrics = {
  total: 0,
  resolvedPercent: 0,
  avgResolutionHours: 0,
  slaBreachPercent: 0,
  sdgCounts: {},
};

function toDateTimeLocal(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  const tzOffset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - tzOffset * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function fromDateTimeLocal(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export default function AdminDashboard() {
  const { user, loading } = useUser();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [drafts, setDrafts] = useState<Record<string, IssueDraft>>({});
  const [metrics, setMetrics] = useState<AdminMetrics>(defaultMetrics);
  const [fetching, setFetching] = useState(false);
  const [savingIssueId, setSavingIssueId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const adminUser = Boolean(user && isAdmin(profile));

  const refreshMetrics = async () => {
    try {
      const data = await apiFetch<AdminMetrics>("/api/admin/metrics");
      setMetrics(data);
    } catch {
      setMetrics(defaultMetrics);
    }
  };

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
      setProfile((data as Profile) ?? null);
    };

    loadProfile();
  }, [user]);

  useEffect(() => {
    if (!adminUser) {
      return;
    }

    const loadIssues = async () => {
      setFetching(true);
      const { data } = await supabase
        .from("issues")
        .select("*")
        .order("created_at", { ascending: false });
      const loadedIssues = (data as Issue[]) ?? [];
      setIssues(loadedIssues);
      setDrafts(
        loadedIssues.reduce<Record<string, IssueDraft>>((acc, issue) => {
          const mappedTarget = sdgMapping[issue.category]?.target ?? "";
          acc[issue.id] = {
            status: issue.status,
            department: issue.department ?? "",
            sla_deadline: toDateTimeLocal(issue.sla_deadline),
            sdg_goal: issue.sdg_goal ? String(issue.sdg_goal) : "",
            sdg_target: issue.sdg_target ?? mappedTarget,
          };
          return acc;
        }, {})
      );
      setFetching(false);
    };

    loadIssues();
    refreshMetrics();
  }, [adminUser]);

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (statusFilter !== "All" && issue.status !== statusFilter) return false;
      if (categoryFilter !== "All" && issue.category !== categoryFilter) return false;
      if (priorityFilter !== "All" && issue.priority !== priorityFilter) return false;
      if (startDate) {
        const start = new Date(startDate).getTime();
        if (new Date(issue.created_at).getTime() < start) return false;
      }
      if (endDate) {
        const end = new Date(endDate).getTime();
        if (new Date(issue.created_at).getTime() > end) return false;
      }
      return true;
    });
  }, [issues, statusFilter, categoryFilter, priorityFilter, startDate, endDate]);

  const setPresetSla = (issueId: string, hours: number) => {
    const deadline = new Date(Date.now() + hours * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 16);
    setDrafts((prev) => ({
      ...prev,
      [issueId]: {
        ...prev[issueId],
        sla_deadline: deadline,
      },
    }));
  };

  const saveRow = async (issue: Issue) => {
    const draft = drafts[issue.id];
    if (!draft) return;

    setSavingIssueId(issue.id);
    try {
      await apiFetch<{ issue: Issue }>(`/api/issues/${issue.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: draft.status,
          department: draft.department || null,
          sla_deadline: fromDateTimeLocal(draft.sla_deadline),
          sdg_goal: draft.sdg_goal ? Number(draft.sdg_goal) : null,
          sdg_target: draft.sdg_target || null,
        }),
      });

      const { data } = await supabase
        .from("issues")
        .select("*")
        .eq("id", issue.id)
        .single();
      if (data) {
        setIssues((prev) => prev.map((row) => (row.id === issue.id ? (data as Issue) : row)));
      }
      await refreshMetrics();
      toast.success("Issue updated.");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Update failed.";
      toast.error(message);
    } finally {
      setSavingIssueId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-12">
      <div className="grid gap-8 lg:grid-cols-[1.5fr_0.9fr]">
        <div className="space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">
              Admin Ops
            </p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-100">
              Operations dashboard
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Full lifecycle controls, SLA management, and SDG mapping.
            </p>
          </div>

          {!user && !loading ? (
            <div className="glass rounded-3xl p-6 text-sm text-slate-300">
              Admin access requires authentication.
            </div>
          ) : null}

          {adminUser ? (
            <>
              <div className="grid gap-3 md:grid-cols-4">
                <div className="glass rounded-2xl p-4">
                  <p className="text-xs uppercase text-slate-400">Total</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-100">{metrics.total}</p>
                </div>
                <div className="glass rounded-2xl p-4">
                  <p className="text-xs uppercase text-slate-400">Resolved</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-100">
                    {metrics.resolvedPercent.toFixed(1)}%
                  </p>
                </div>
                <div className="glass rounded-2xl p-4">
                  <p className="text-xs uppercase text-slate-400">Avg Resolve</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-100">
                    {metrics.avgResolutionHours.toFixed(1)}h
                  </p>
                </div>
                <div className="glass rounded-2xl p-4">
                  <p className="text-xs uppercase text-slate-400">SLA Breach</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-100">
                    {metrics.slaBreachPercent.toFixed(1)}%
                  </p>
                </div>
              </div>

              <div className="glass grid gap-3 rounded-3xl p-4 md:grid-cols-5">
                <select
                  className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="All">All statuses</option>
                  {statuses.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <select
                  className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                >
                  <option value="All">All categories</option>
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <select
                  className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                  value={priorityFilter}
                  onChange={(event) => setPriorityFilter(event.target.value)}
                >
                  <option value="All">All priorities</option>
                  {priorities.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                />
                <input
                  type="date"
                  className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </div>

              <div className="glass overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-sm text-slate-300">
                  <span>{filteredIssues.length} issues</span>
                  <span>{fetching ? "Refreshing..." : "Live"}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1400px] text-left text-sm">
                    <thead className="text-xs uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-3">Issue</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Priority</th>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-4 py-3">SLA</th>
                        <th className="px-4 py-3">SDG</th>
                        <th className="px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {filteredIssues.map((issue) => {
                        const draft = drafts[issue.id];
                        if (!draft) return null;
                        const breached = isSlaBreached(issue.sla_deadline, issue.status);

                        return (
                          <tr key={issue.id} className="align-top text-slate-200">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-cyan-200">
                                {issue.title || issue.category}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">{issue.category}</p>
                              <p className="mt-1 text-xs text-slate-500">{formatDate(issue.created_at)}</p>
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge status={issue.status} />
                              <select
                                className="mt-2 w-40 rounded-xl border border-white/10 bg-slate-950/70 px-2 py-1 text-xs"
                                value={draft.status}
                                onChange={(event) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [issue.id]: {
                                      ...prev[issue.id],
                                      status: event.target.value,
                                    },
                                  }))
                                }
                              >
                                {statuses.map((item) => (
                                  <option key={item} value={item}>
                                    {item}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3">
                              <PriorityBadge priority={issue.priority} />
                            </td>
                            <td className="px-4 py-3">
                              <select
                                className="w-44 rounded-xl border border-white/10 bg-slate-950/70 px-2 py-1 text-xs"
                                value={draft.department}
                                onChange={(event) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [issue.id]: {
                                      ...prev[issue.id],
                                      department: event.target.value,
                                    },
                                  }))
                                }
                              >
                                <option value="">Unassigned</option>
                                {departments.map((item) => (
                                  <option key={item} value={item}>
                                    {item}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="datetime-local"
                                className="w-48 rounded-xl border border-white/10 bg-slate-950/70 px-2 py-1 text-xs"
                                value={draft.sla_deadline}
                                onChange={(event) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [issue.id]: {
                                      ...prev[issue.id],
                                      sla_deadline: event.target.value,
                                    },
                                  }))
                                }
                              />
                              <div className="mt-2 flex gap-1 text-xs">
                                {[24, 48, 72].map((hours) => (
                                  <button
                                    key={hours}
                                    type="button"
                                    onClick={() => setPresetSla(issue.id, hours)}
                                    className="rounded-full border border-white/15 px-2 py-1 text-slate-300"
                                  >
                                    {hours}h
                                  </button>
                                ))}
                              </div>
                              <p className={`mt-2 text-xs ${breached ? "text-rose-300" : "text-emerald-300"}`}>
                                {issue.sla_deadline ? (breached ? "Breached" : "On track") : "Not set"}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <div className="space-y-2">
                                <select
                                  className="w-28 rounded-xl border border-white/10 bg-slate-950/70 px-2 py-1 text-xs"
                                  value={draft.sdg_goal}
                                  onChange={(event) =>
                                    setDrafts((prev) => ({
                                      ...prev,
                                      [issue.id]: {
                                        ...prev[issue.id],
                                        sdg_goal: event.target.value,
                                      },
                                    }))
                                  }
                                >
                                  <option value="">Goal</option>
                                  {Array.from({ length: 17 }, (_, idx) => idx + 1).map((goal) => (
                                    <option key={goal} value={String(goal)}>
                                      Goal {goal}
                                    </option>
                                  ))}
                                </select>
                                <input
                                  className="w-28 rounded-xl border border-white/10 bg-slate-950/70 px-2 py-1 text-xs"
                                  value={draft.sdg_target}
                                  onChange={(event) =>
                                    setDrafts((prev) => ({
                                      ...prev,
                                      [issue.id]: {
                                        ...prev[issue.id],
                                        sdg_target: event.target.value,
                                      },
                                    }))
                                  }
                                  placeholder="Target"
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-col gap-2">
                                <button
                                  type="button"
                                  onClick={() => saveRow(issue)}
                                  disabled={savingIssueId === issue.id}
                                  className="rounded-full bg-cyan-400 px-3 py-1 text-xs font-semibold text-slate-950"
                                >
                                  {savingIssueId === issue.id ? "Saving..." : "Save"}
                                </button>
                                <Link
                                  href={`/admin/issue/${issue.id}`}
                                  className="rounded-full border border-white/15 px-3 py-1 text-center text-xs text-slate-200"
                                >
                                  Open issue detail
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="glass rounded-3xl p-4 text-sm">
                <p className="font-semibold text-slate-100">SDG analytics</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {Object.entries(metrics.sdgCounts).map(([goal, count]) => (
                    <span key={goal} className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">
                      {goal}: {count}
                    </span>
                  ))}
                  {!Object.keys(metrics.sdgCounts).length ? (
                    <span className="text-xs text-slate-500">No SDG data yet.</span>
                  ) : null}
                </div>
              </div>
            </>
          ) : user && profile ? (
            <div className="glass rounded-3xl p-6 text-sm text-rose-200">
              You are signed in but not authorized as an admin.
            </div>
          ) : null}
        </div>

        <div className="space-y-4">
          <AdminAuthPanel />
          <div className="glass rounded-3xl p-6 text-sm text-slate-300">
            <p className="text-slate-200">Admin tips</p>
            <ul className="mt-3 space-y-2 text-xs text-slate-400">
              <li>Use table controls for quick status/SLA/SDG updates.</li>
              <li>Use issue detail for internal notes, resolve proof, and reopen.</li>
              <li>Only admin role can apply lifecycle changes.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}