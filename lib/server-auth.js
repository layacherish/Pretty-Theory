import { createClient } from "@supabase/supabase-js";

const projectUrl = () => process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL || "https://qizsepqhxtymojevilyf.supabase.co";

export function sendJson(res, status, payload) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).json(payload);
}

export function getSupabaseAdmin() {
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Supabase server key is not configured.");
  return createClient(projectUrl(), key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function requireUser(req) {
  const authorization = req.headers.authorization || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return { error: "Please sign in to continue.", status: 401 };
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!anonKey) return { error: "Account verification is not configured yet.", status: 503 };
  const supabase = createClient(projectUrl(), anonKey, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return { error: "Your session has expired. Please sign in again.", status: 401 };
  return { supabase, user: data.user };
}

export function allowedSiteOrigin(req) {
  const origin = req.headers.origin || "";
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();
    if (host === "prettytheory.me" || host === "www.prettytheory.me" || (host.endsWith(".vercel.app") && host.includes("pretty-theory"))) {
      return parsed.origin;
    }
  } catch {}
  return process.env.PRETTY_THEORY_SITE_URL || "https://prettytheory.me";
}
