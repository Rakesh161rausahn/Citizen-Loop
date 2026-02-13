import { requireAdmin } from "@/lib/supabaseRoute";

type ReopenBody = {
  comment?: string;
};

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin(req);
  if (!admin.ok) return admin.response;

  const body = (await req.json()) as ReopenBody;

  const now = new Date().toISOString();
  const { data: issue, error: updateError } = await admin.supabase
    .from("issues")
    .update({
      status: "In Progress",
      resolved_at: null,
      updated_at: now,
    })
    .eq("id", params.id)
    .select("*")
    .single();

  if (updateError) {
    return Response.json({ error: updateError.message }, { status: 400 });
  }

  const { error: timelineError } = await admin.supabase.from("issue_timeline").insert({
    issue_id: params.id,
    status: "In Progress",
    comment: body.comment?.trim() || "Issue reopened by admin.",
    created_by: admin.user.id,
  });

  if (timelineError) {
    return Response.json(
      {
        error: timelineError.message,
        issue,
      },
      { status: 400 }
    );
  }

  return Response.json({ issue });
}