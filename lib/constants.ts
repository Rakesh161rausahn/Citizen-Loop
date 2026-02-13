export const categories = [
  "Waste",
  "Water",
  "Road",
  "Hazard",
  "Streetlight",
  "Other",
] as const;

export const priorities = ["Low", "Medium", "High"] as const;

export const statuses = [
  "Submitted",
  "Reviewed",
  "Assigned",
  "In Progress",
  "Resolved",
  "Closed",
] as const;

export const departments = [
  "Sanitation",
  "Water",
  "Roads",
  "Electrical",
  "Hazards",
] as const;

export const sdgMapping = {
  Waste: {
    goal: 11,
    target: "11.6",
    label: "Reduce environmental impact of cities (waste, air, municipal).",
  },
  Water: {
    goal: 6,
    target: "6.3",
    label: "Improve water quality & wastewater treatment.",
  },
  Road: {
    goal: 9,
    target: "9.1",
    label: "Develop resilient infrastructure for access.",
  },
  Hazard: {
    goal: 11,
    target: "11.5",
    label: "Reduce impact of disasters & hazards.",
  },
  Streetlight: {
    goal: 7,
    target: "7.3",
    label: "Improve energy efficiency in infrastructure.",
  },
  Other: {
    goal: 16,
    target: "16.6",
    label: "Effective, accountable public services.",
  },
} as const;

export const statusColors: Record<string, string> = {
  Submitted: "bg-slate-700/70 text-slate-200",
  Reviewed: "bg-blue-500/20 text-blue-200",
  Assigned: "bg-indigo-500/20 text-indigo-200",
  "In Progress": "bg-amber-500/20 text-amber-200",
  Resolved: "bg-emerald-500/20 text-emerald-200",
  Closed: "bg-slate-500/20 text-slate-200",
};

export const priorityColors: Record<string, string> = {
  Low: "bg-emerald-500/20 text-emerald-200",
  Medium: "bg-amber-500/20 text-amber-200",
  High: "bg-rose-500/20 text-rose-200",
};
