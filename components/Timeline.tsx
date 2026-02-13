import type { IssueTimeline } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";

export default function Timeline({ items }: { items: IssueTimeline[] }) {
  if (!items.length) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-slate-400">
        No status updates yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <div
          key={item.id}
          className="glass flex flex-col gap-2 rounded-2xl p-4"
        >
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={item.status} />
            <span className="text-xs text-slate-400">
              {formatDate(item.created_at)}
            </span>
          </div>
          {item.comment ? (
            <p className="text-sm text-slate-200">{item.comment}</p>
          ) : (
            <p className="text-sm text-slate-400">No comment added.</p>
          )}
        </div>
      ))}
    </div>
  );
}