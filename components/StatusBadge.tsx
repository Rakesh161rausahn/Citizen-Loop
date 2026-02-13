import clsx from "clsx";
import { priorityColors, statusColors } from "@/lib/constants";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={clsx(
        "rounded-full px-3 py-1 text-xs font-semibold",
        statusColors[status] ?? "bg-slate-700/50 text-slate-200"
      )}
    >
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span
      className={clsx(
        "rounded-full px-3 py-1 text-xs font-semibold",
        priorityColors[priority] ?? "bg-slate-700/50 text-slate-200"
      )}
    >
      {priority}
    </span>
  );
}