"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import toast from "react-hot-toast";
import AdminAuthPanel from "@/components/AdminAuthPanel";
import { PriorityBadge, StatusBadge } from "@/components/StatusBadge";
import Timeline from "@/components/Timeline";
import {
  categories,
  departments,
  priorities,
  sdgMapping,
  statuses,
} from "@/lib/constants";
import { apiFetch } from "@/lib/apiClient";
import { isAdmin } from "@/lib/roles";
import { supabase } from "@/lib/supabaseClient";
import type { Issue, IssueTimeline, Profile } from "@/lib/types";
import { formatDate, isSlaBreached } from "@/lib/utils";
import { useUser } from "@/lib/useUser";

const MapViewer = dynamic(() => import("@/components/MapViewer"), {
  ssr: false,
});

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

export default function AdminIssueDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useUser();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [issue, setIssue] = useState<Issue | null>(null);
  const [timeline, setTimeline] = useState<IssueTimeline[]>([]);
  const [internalNote, setInternalNote] = useState("");
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState<string>("Waste");
  const [priority, setPriority] = useState<string>("Low");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("Submitted");
  const [department, setDepartment] = useState<string>("");
  const [slaDeadline, setSlaDeadline] = useState("");
  const [sdgGoal, setSdgGoal] = useState<string>("");
  const [sdgTarget, setSdgTarget] = useState("");

  const [publicComment, setPublicComment] = useState("");
  const [resolutionNote, setResolutionNote] = useState("");
  const [resolutionProofNote, setResolutionProofNote] = useState("");
  const [resolutionFile, setResolutionFile] = useState<File | null>(null);
  const [updating, setUpdating] = useState(false);
  const [savingInternal, setSavingInternal] = useState(false);

  const suggestion = useMemo(() => {
    if (!issue) return null;
    return sdgMapping[issue.category];
  }, [issue]);

  const loadAll = async (issueId: string) => {
    const { data: issueData, error: issueError } = await supabase
      .from("issues")
      .select("*")
      .eq("id", issueId)
      .single();

    if (issueError) {
      toast.error(issueError.message);
      setLoading(false);
      return;
    }

    const issueItem = issueData as Issue;
    setIssue(issueItem);
    setCategory(issueItem.category);
    setPriority(issueItem.priority);
    setDescription(issueItem.description);
    setStatus(issueItem.status);
    setDepartment(issueItem.department ?? "");
    setSlaDeadline(toDateTimeLocal(issueItem.sla_deadline));
    setSdgGoal(issueItem.sdg_goal ? String(issueItem.sdg_goal) : "");
    setSdgTarget(issueItem.sdg_target ?? sdgMapping[issueItem.category].target);
    setResolutionNote(issueItem.resolution_note ?? "");
    setResolutionProofNote(issueItem.resolution_proof_note ?? "");

    const { data: timelineData } = await supabase
      .from("issue_timeline")
      .select("*")
      .eq("issue_id", issueId)
      .order("created_at", { ascending: false });
    setTimeline((timelineData as IssueTimeline[]) ?? []);

    const { data: internalData } = await supabase
      .from("issue_internal_notes")
      .select("note")
      .eq("issue_id", issueId)
      .single();
    setInternalNote((internalData?.note as string | undefined) ?? "");

    setLoading(false);
  };

  useEffect(() => {
    if (!user) {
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
    if (!id || !isAdmin(profile)) return;
    setLoading(true);
    loadAll(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, profile?.role]);

  const handleSaveIssue = async () => {
    if (!issue) return;
    setUpdating(true);
    try {
      await apiFetch<{ issue: Issue }>(`/api/issues/${issue.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          category,
          priority,
          description,
          status,
          department: department || null,
          sla_deadline: fromDateTimeLocal(slaDeadline),
          sdg_goal: sdgGoal ? Number(sdgGoal) : null,
          sdg_target: sdgTarget || null,
        }),
      });

      toast.success("Issue updated.");
      await loadAll(issue.id);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Update failed.";
      toast.error(message);
    } finally {
      setUpdating(false);
    }
  };

  const handleAddTimelineComment = async () => {
    if (!issue || !publicComment.trim()) {
      toast.error("Add a public update comment first.");
      return;
    }

    setUpdating(true);
    try {
      await apiFetch<{ timeline: IssueTimeline }>(`/api/issues/${issue.id}/timeline`, {
        method: "POST",
        body: JSON.stringify({
          status,
          comment: publicComment,
        }),
      });
      setPublicComment("");
      toast.success("Timeline update added.");
      await loadAll(issue.id);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Timeline update failed.";
      toast.error(message);
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveInternalNote = async () => {
    if (!issue || !user) return;

    setSavingInternal(true);
    try {
      const { error } = await supabase.from("issue_internal_notes").upsert(
        {
          issue_id: issue.id,
          note: internalNote,
          updated_by: user.id,
        },
        { onConflict: "issue_id" }
      );
      if (error) throw error;
      toast.success("Internal note saved.");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to save note.";
      toast.error(message);
    } finally {
      setSavingInternal(false);
    }
  };

  const handleResolve = async () => {
    if (!issue) return;
    setUpdating(true);
    try {
      let proofUrl: string | null = issue.resolution_proof_url;

      if (resolutionFile) {
        const ext = resolutionFile.name.split(".").pop() || "jpg";
        const path = `${issue.id}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("resolution-proofs")
          .upload(path, resolutionFile, { upsert: true });
        if (uploadError) throw uploadError;
        const { data: proofData } = supabase.storage
          .from("resolution-proofs")
          .getPublicUrl(path);
        proofUrl = proofData.publicUrl;
      }

      await apiFetch<{ issue: Issue }>(`/api/issues/${issue.id}/resolve`, {
        method: "POST",
        body: JSON.stringify({
          resolution_note: resolutionNote || null,
          resolution_proof_url: proofUrl,
          resolution_proof_note: resolutionProofNote || null,
          comment: publicComment || "Issue resolved by admin.",
        }),
      });

      toast.success("Issue marked resolved.");
      setResolutionFile(null);
      setPublicComment("");
      await loadAll(issue.id);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Resolve failed.";
      toast.error(message);
    } finally {
      setUpdating(false);
    }
  };

  const handleReopen = async () => {
    if (!issue) return;
    setUpdating(true);
    try {
      await apiFetch<{ issue: Issue }>(`/api/issues/${issue.id}/reopen`, {
        method: "POST",
        body: JSON.stringify({ comment: publicComment || "Issue reopened by admin." }),
      });
      toast.success("Issue reopened.");
      setPublicComment("");
      await loadAll(issue.id);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Reopen failed.";
      toast.error(message);
    } finally {
      setUpdating(false);
    }
  };

  const handleClose = async () => {
    if (!issue) return;
    setUpdating(true);
    try {
      await apiFetch<{ issue: Issue }>(`/api/issues/${issue.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "Closed" }),
      });
      if (publicComment.trim()) {
        await apiFetch<{ timeline: IssueTimeline }>(`/api/issues/${issue.id}/timeline`, {
          method: "POST",
          body: JSON.stringify({ status: "Closed", comment: publicComment }),
        });
      }
      toast.success("Issue closed.");
      setPublicComment("");
      await loadAll(issue.id);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Close failed.";
      toast.error(message);
    } finally {
      setUpdating(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-6xl px-6 py-12">
        <AdminAuthPanel />
      </div>
    );
  }

  if (profile && !isAdmin(profile)) {
    return (
      <div className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="glass rounded-3xl p-6 text-sm text-rose-200">
          You are signed in but not authorized as an admin.
        </div>
      </div>
    );
  }

  if (loading || !issue) {
    return (
      <div className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="glass rounded-3xl p-6 text-sm text-slate-300">Loading issue...</div>
      </div>
    );
  }

  const breached = isSlaBreached(issue.sla_deadline, issue.status);

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-12">
      <div className="grid gap-8 lg:grid-cols-[1.25fr_0.95fr]">
        <div className="space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">Admin Issue Detail</p>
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
            </div>
            <div className="mt-4 grid gap-4 text-sm text-slate-300 md:grid-cols-2">
              <div>
                <p className="text-xs uppercase text-slate-400">Created</p>
                <p>{formatDate(issue.created_at)}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400">SLA deadline</p>
                <p>{issue.sla_deadline ? formatDate(issue.sla_deadline) : "Not set"}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400">SLA status</p>
                <p className={breached ? "text-rose-200" : "text-emerald-200"}>
                  {issue.sla_deadline ? (breached ? "Breached" : "On track") : "-"}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400">Resolution</p>
                <p>{issue.resolution_note || "No resolution note yet."}</p>
              </div>
            </div>
          </div>

          {issue.image_url && (
            <div className="overflow-hidden rounded-3xl border border-white/10">
              <img src={issue.image_url} alt="Issue" className="h-72 w-full object-cover" />
            </div>
          )}

          {issue.resolution_proof_url && (
            <div className="overflow-hidden rounded-3xl border border-emerald-400/30">
              <img
                src={issue.resolution_proof_url}
                alt="Resolution proof"
                className="h-72 w-full object-cover"
              />
            </div>
          )}

          <div className="overflow-hidden rounded-3xl border border-white/10">
            <MapViewer position={{ lat: issue.lat, lng: issue.lng }} height={320} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-100">Timeline (public)</h2>
            <div className="mt-3">
              <Timeline items={timeline} />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="glass rounded-3xl p-6">
            <p className="text-sm font-semibold text-slate-100">Edit issue fields</p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs uppercase text-slate-400">Category</label>
                <select
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs uppercase text-slate-400">Priority</label>
                <select
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                  value={priority}
                  onChange={(event) => setPriority(event.target.value)}
                >
                  {priorities.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs uppercase text-slate-400">Description correction</label>
                <textarea
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                  rows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </div>

              <div>
                <label className="text-xs uppercase text-slate-400">Status</label>
                <select
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  {statuses.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs uppercase text-slate-400">Department</label>
                <select
                  className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                  value={department}
                  onChange={(event) => setDepartment(event.target.value)}
                >
                  <option value="">Unassigned</option>
                  {departments.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs uppercase text-slate-400">SLA deadline</label>
                <div className="mt-2 flex gap-2">
                  <input
                    type="datetime-local"
                    className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                    value={slaDeadline}
                    onChange={(event) => setSlaDeadline(event.target.value)}
                  />
                  {[24, 48, 72].map((hours) => (
                    <button
                      key={hours}
                      type="button"
                      onClick={() =>
                        setSlaDeadline(
                          new Date(Date.now() + hours * 60 * 60 * 1000)
                            .toISOString()
                            .slice(0, 16)
                        )
                      }
                      className="rounded-full border border-white/10 px-2 text-xs text-slate-200"
                    >
                      {hours}h
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="text-xs uppercase text-slate-400">SDG goal</label>
                  <select
                    className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                    value={sdgGoal}
                    onChange={(event) => setSdgGoal(event.target.value)}
                  >
                    <option value="">Select goal</option>
                    {Array.from({ length: 17 }, (_, idx) => idx + 1).map((goal) => (
                      <option key={goal} value={String(goal)}>
                        Goal {goal}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs uppercase text-slate-400">SDG target</label>
                  <input
                    className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
                    value={sdgTarget}
                    onChange={(event) => setSdgTarget(event.target.value)}
                  />
                </div>
              </div>

              {suggestion && (
                <div className="rounded-2xl border border-dashed border-cyan-400/40 bg-cyan-400/10 p-4 text-xs text-cyan-200">
                  Suggested SDG: Goal {suggestion.goal} - Target {suggestion.target}
                </div>
              )}

              <button
                type="button"
                onClick={handleSaveIssue}
                disabled={updating}
                className="w-full rounded-full bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950"
              >
                {updating ? "Saving..." : "Save issue changes"}
              </button>
            </div>
          </div>

          <div className="glass rounded-3xl p-6">
            <p className="text-sm font-semibold text-slate-100">Public update comment</p>
            <textarea
              className="mt-3 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
              rows={3}
              value={publicComment}
              onChange={(event) => setPublicComment(event.target.value)}
              placeholder="Add update visible to user timeline"
            />
            <button
              type="button"
              onClick={handleAddTimelineComment}
              disabled={updating}
              className="mt-3 w-full rounded-full border border-white/20 px-4 py-2 text-sm text-slate-200"
            >
              Add timeline update
            </button>
          </div>

          <div className="glass rounded-3xl p-6">
            <p className="text-sm font-semibold text-slate-100">Internal notes (admin-only)</p>
            <textarea
              className="mt-3 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
              rows={4}
              value={internalNote}
              onChange={(event) => setInternalNote(event.target.value)}
              placeholder="Internal notes not visible to users/public"
            />
            <button
              type="button"
              onClick={handleSaveInternalNote}
              disabled={savingInternal}
              className="mt-3 w-full rounded-full border border-white/20 px-4 py-2 text-sm text-slate-200"
            >
              {savingInternal ? "Saving..." : "Save internal note"}
            </button>
          </div>

          <div className="glass rounded-3xl p-6">
            <p className="text-sm font-semibold text-slate-100">Resolve / Reopen / Close</p>
            <textarea
              className="mt-3 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
              rows={3}
              value={resolutionNote}
              onChange={(event) => setResolutionNote(event.target.value)}
              placeholder="Resolution note"
            />
            <input
              type="file"
              accept="image/*"
              className="mt-3 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
              onChange={(event) => setResolutionFile(event.target.files?.[0] ?? null)}
            />
            <input
              className="mt-3 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm"
              placeholder="Resolution proof note"
              value={resolutionProofNote}
              onChange={(event) => setResolutionProofNote(event.target.value)}
            />

            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleResolve}
                disabled={updating}
                className="rounded-full bg-emerald-400 px-3 py-2 text-sm font-semibold text-slate-950"
              >
                Mark Resolved
              </button>
              <button
                type="button"
                onClick={handleReopen}
                disabled={updating}
                className="rounded-full border border-amber-300/40 px-3 py-2 text-sm text-amber-200"
              >
                Reopen
              </button>
              <button
                type="button"
                onClick={handleClose}
                disabled={updating}
                className="rounded-full border border-white/20 px-3 py-2 text-sm text-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
