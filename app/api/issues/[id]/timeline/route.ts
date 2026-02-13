import { requireAdmin } from "@/lib/supabaseRoute";

type TimelineBody = {
  status?: string;
  comment?: string;
};

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin(req);
  if (!admin.ok) return admin.response;

  const body = (await req.json()) as TimelineBody;

  const { data: issue, error: issueError } = await admin.supabase
    .from("issues")
    .select("status")
    .eq("id", params.id)
    .single();

  if (issueError || !issue) {
    return Response.json({ error: "Issue not found" }, { status: 404 });
  }

  const payload = {
    issue_id: params.id,
    status: body.status ?? issue.status,
    comment: body.comment?.trim() || null,
    created_by: admin.user.id,
  };

  // Keep issue lifecycle state consistent with timeline status updates.
  if (body.status && body.status !== issue.status) {
    const issueUpdates: Record<string, string | null> = {
      status: body.status,
    };
    if (body.status === "Resolved" || body.status === "Closed") {
      issueUpdates.resolved_at = new Date().toISOString();
    } else {
      issueUpdates.resolved_at = null;
    }

    const { error: updateIssueError } = await admin.supabase
      .from("issues")
      .update(issueUpdates)
      .eq("id", params.id);

    if (updateIssueError) {
      return Response.json({ error: updateIssueError.message }, { status: 400 });
    }
  }

  const { data, error } = await admin.supabase
    .from("issue_timeline")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }

  return Response.json({ timeline: data });
}
