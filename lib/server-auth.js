import { createClient } from "@supabase/supabase-js";

export function sendJson(res, status, payload) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).json(payload);
}

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL || "https://qizsepqhxtymojevilyf.supabase.co";
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Supabase server key is not configured.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function requireUser(req) {
  const authorization = req.headers.authorization || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return { error: "Please sign in to continue.", status: 401 };
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return { error: "Your session has expired. Please sign in again.", status: 401 };
  return { admin, user: data.user };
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
