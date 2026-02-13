import { requireAdmin } from "@/lib/supabaseRoute";

type PatchIssueBody = {
  title?: string | null;
  category?: string;
  priority?: string;
  description?: string;
  status?: string;
  department?: string | null;
  sla_deadline?: string | null;
  sdg_goal?: number | null;
  sdg_target?: string | null;
};

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin(req);
  if (!admin.ok) return admin.response;

  const body = (await req.json()) as PatchIssueBody;
  const updates: Record<string, unknown> = {};

  if (body.title !== undefined) updates.title = body.title;
  if (body.category !== undefined) updates.category = body.category;
  if (body.priority !== undefined) updates.priority = body.priority;
  if (body.description !== undefined) updates.description = body.description;
  if (body.status !== undefined) updates.status = body.status;
  if (body.department !== undefined) updates.department = body.department;
  if (body.sla_deadline !== undefined) updates.sla_deadline = body.sla_deadline;
  if (body.sdg_goal !== undefined) updates.sdg_goal = body.sdg_goal;
  if (body.sdg_target !== undefined) updates.sdg_target = body.sdg_target;

  const { data: existing, error: existingError } = await admin.supabase
    .from("issues")
    .select("status")
    .eq("id", params.id)
    .single();

  if (existingError || !existing) {
    return Response.json({ error: "Issue not found" }, { status: 404 });
  }

  const statusChanged = Boolean(body.status && body.status !== existing.status);
  const shouldSetResolvedAt = body.status === "Resolved" || body.status === "Closed";
  if (shouldSetResolvedAt) {
    updates.resolved_at = new Date().toISOString();
  }
  if (body.status && !shouldSetResolvedAt) {
    updates.resolved_at = null;
  }

  const { data, error } = await admin.supabase
    .from("issues")
    .update(updates)
    .eq("id", params.id)
    .select("*")
    .single();

  if (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }

  if (statusChanged && body.status) {
    await admin.supabase.from("issue_timeline").insert({
      issue_id: params.id,
      status: body.status,
      comment: `Status changed to ${body.status}.`,
      created_by: admin.user.id,
    });
  }

  return Response.json({ issue: data });
}
