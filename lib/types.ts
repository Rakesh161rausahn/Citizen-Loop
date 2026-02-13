export type IssueStatus =
  | "Submitted"
  | "Reviewed"
  | "Assigned"
  | "In Progress"
  | "Resolved"
  | "Closed";

export type IssuePriority = "Low" | "Medium" | "High";

export type IssueCategory =
  | "Waste"
  | "Water"
  | "Road"
  | "Hazard"
  | "Streetlight"
  | "Other";

export type IssueDepartment =
  | "Sanitation"
  | "Water"
  | "Roads"
  | "Electrical"
  | "Hazards";

export type Issue = {
  id: string;
  reporter_id: string | null;
  title: string | null;
  description: string;
  category: IssueCategory;
  priority: IssuePriority;
  status: IssueStatus;
  department: IssueDepartment | null;
  lat: number;
  lng: number;
  address_text: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  sla_deadline: string | null;
  resolved_at: string | null;
  resolution_note: string | null;
  resolution_proof_url: string | null;
  resolution_proof_note: string | null;
  sdg_goal: number | null;
  sdg_target: string | null;
};

export type IssueTimeline = {
  id: string;
  issue_id: string;
  status: IssueStatus;
  comment: string | null;
  created_by: string | null;
  created_at: string;
};

export type Profile = {
  id: string;
  role: "user" | "admin";
  name: string | null;
  created_at: string;
};
