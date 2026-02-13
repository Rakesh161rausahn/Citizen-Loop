import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function getRequiredEnv(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(`Missing ${name}.`);
  }
  return value;
}

const resolvedSupabaseUrl = getRequiredEnv(
  supabaseUrl,
  "NEXT_PUBLIC_SUPABASE_URL"
);
const resolvedSupabaseAnonKey = getRequiredEnv(
  supabaseAnonKey,
  "NEXT_PUBLIC_SUPABASE_ANON_KEY"
);

function getAuthHeader(req: Request): string | null {
  const header = req.headers.get("authorization");
  if (!header) return null;
  return header;
}

export function createRouteSupabase(req: Request): SupabaseClient {
  const authorization = getAuthHeader(req);

  return createClient(resolvedSupabaseUrl, resolvedSupabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: authorization ? { Authorization: authorization } : {},
    },
  });
}

export function createPublicSupabase(): SupabaseClient {
  return createClient(resolvedSupabaseUrl, resolvedSupabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function requireAuth(req: Request): Promise<
  | { ok: true; supabase: SupabaseClient; user: User }
  | { ok: false; response: Response }
> {
  const supabase = createRouteSupabase(req);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return { ok: true, supabase, user };
}

export async function requireAdmin(req: Request): Promise<
  | { ok: true; supabase: SupabaseClient; user: User }
  | { ok: false; response: Response }
> {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth;

  const { supabase, user } = auth;
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || profile.role !== "admin") {
    return {
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { ok: true, supabase, user };
}
