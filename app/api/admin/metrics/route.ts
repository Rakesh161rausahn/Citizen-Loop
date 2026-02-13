import { differenceInHours, parseISO } from "date-fns";
import { requireAdmin } from "@/lib/supabaseRoute";

export async function GET(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin.ok) return admin.response;

  const { data: issues, error } = await admin.supabase
    .from("issues")
    .select("status, created_at, resolved_at, sla_deadline, sdg_goal");

  if (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }

  const list = issues ?? [];
  const total = list.length;
  const resolved = list.filter((item) => ["Resolved", "Closed"].includes(item.status));
  const resolvedPercent = total ? (resolved.length / total) * 100 : 0;

  const resolutionHours = resolved
    .filter((item) => item.resolved_at)
    .map((item) =>
      Math.max(
        0,
        differenceInHours(parseISO(item.resolved_at as string), parseISO(item.created_at))
      )
    );

  const avgResolutionHours = resolutionHours.length
    ? resolutionHours.reduce((a, b) => a + b, 0) / resolutionHours.length
    : 0;

  const withSla = list.filter((item) => item.sla_deadline);
  const breached = withSla.filter((item) => {
    if (["Resolved", "Closed"].includes(item.status)) return false;
    return new Date(item.sla_deadline as string).getTime() < Date.now();
  });
  const slaBreachPercent = withSla.length ? (breached.length / withSla.length) * 100 : 0;

  const sdgCounts = list.reduce<Record<string, number>>((acc, item) => {
    const key = item.sdg_goal ? `Goal ${item.sdg_goal}` : "Unmapped";
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  return Response.json({
    total,
    resolvedPercent,
    avgResolutionHours,
    slaBreachPercent,
    sdgCounts,
  });
}