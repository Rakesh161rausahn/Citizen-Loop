import { requireAdmin } from "@/lib/supabaseRoute";

type ResolveBody = {
  resolution_note?: string | null;
  resolution_proof_url?: string | null;
  resolution_proof_note?: string | null;
  comment?: string;
};

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin(req);
  if (!admin.ok) return admin.response;

  const body = (await req.json()) as ResolveBody;

  const { data: issue, error: issueError } = await admin.supabase
    .from("issues")
    .select("id")
    .eq("id", params.id)
    .single();

  if (issueError || !issue) {
    return Response.json({ error: "Issue not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const { data: updatedIssue, error: updateError } = await admin.supabase
    .from("issues")
    .update({
      status: "Resolved",
      resolved_at: now,
      resolution_note: body.resolution_note ?? null,
      resolution_proof_url: body.resolution_proof_url ?? null,
      resolution_proof_note: body.resolution_proof_note ?? null,
      updated_at: now,
    })
    .eq("id", params.id)
    .select("*")
    .single();

  if (updateError) {
    return Response.json({ error: updateError.message }, { status: 400 });
  }

  const timelineComment = body.comment?.trim() || "Issue resolved by admin.";
  const { error: timelineError } = await admin.supabase.from("issue_timeline").insert({
    issue_id: params.id,
    status: "Resolved",
    comment: timelineComment,
    created_by: admin.user.id,
  });

  if (timelineError) {
    return Response.json(
      {
        error: timelineError.message,
        issue: updatedIssue,
      },
      { status: 400 }
    );
  }

  return Response.json({ issue: updatedIssue });
}