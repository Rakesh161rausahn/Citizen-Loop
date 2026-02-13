import { format, formatDistanceToNowStrict, parseISO } from "date-fns";

export function formatDate(value?: string | null) {
  if (!value) return "-";
  try {
    return format(parseISO(value), "MMM d, yyyy h:mm a");
  } catch {
    return value;
  }
}

export function formatRelative(value?: string | null) {
  if (!value) return "-";
  try {
    return formatDistanceToNowStrict(parseISO(value), { addSuffix: true });
  } catch {
    return value;
  }
}

export function isSlaBreached(
  deadline?: string | null,
  status?: string | null
) {
  if (!deadline) return false;
  if (status === "Resolved" || status === "Closed") return false;
  return new Date(deadline).getTime() < Date.now();
}

export function toTitleCase(value: string) {
  return value
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}