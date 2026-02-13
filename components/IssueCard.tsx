import Link from "next/link";
import type { Issue } from "@/lib/types";
import { formatDate, isSlaBreached } from "@/lib/utils";
import { PriorityBadge, StatusBadge } from "@/components/StatusBadge";

export default function IssueCard({ issue, href }: { issue: Issue; href: string }) {
  const breached = isSlaBreached(issue.sla_deadline, issue.status);

  return (
    <Link
      href={href}
      className="glass flex flex-col gap-3 rounded-2xl p-4 transition hover:-translate-y-0.5 hover:border-cyan-400/40"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm text-cyan-200">{issue.category}</p>
        <div className="flex items-center gap-2">
          <PriorityBadge priority={issue.priority} />
          <StatusBadge status={issue.status} />
        </div>
      </div>
      <div>
        <p className="text-lg font-semibold text-slate-100">
          {issue.title || "Reported Issue"}
        </p>
        <p className="mt-1 text-sm text-slate-300">
          {issue.description}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <span>Created {formatDate(issue.created_at)}</span>
        <span>{issue.department ?? "Unassigned"}</span>
        <span
          className={
            breached
              ? "rounded-full bg-rose-500/20 px-2 py-1 text-rose-200"
              : "text-slate-400"
          }
        >
          {breached ? "SLA breached" : "SLA ok"}
        </span>
      </div>
    </Link>
  );
}