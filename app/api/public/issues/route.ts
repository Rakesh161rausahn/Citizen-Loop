import { createPublicSupabase } from "@/lib/supabaseRoute";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function jsonNoStore(body: unknown, init?: ResponseInit) {
  return Response.json(body, {
    ...init,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      ...(init?.headers ?? {}),
    },
  });
}

export async function GET() {
  const supabase = createPublicSupabase();
  const safeFields =
    "id, category, status, priority, lat, lng, created_at, sla_deadline, resolved_at, sdg_goal, sdg_target";

  const { data: fromView, error: viewError } = await supabase
    .from("public_issues_safe")
    .select(safeFields)
    .order("created_at", { ascending: false });

  if (!viewError) {
    return jsonNoStore({ issues: fromView ?? [] });
  }

  // Fallback for projects that haven't applied latest schema view yet.
  const { data: fromTable, error: tableError } = await supabase
    .from("issues")
    .select(safeFields)
    .order("created_at", { ascending: false });

  if (tableError) {
    return jsonNoStore({ error: tableError.message }, { status: 400 });
  }

  return jsonNoStore({ issues: fromTable ?? [] });
}
