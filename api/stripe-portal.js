import { allowedSiteOrigin, requireUser, sendJson } from "../lib/server-auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return sendJson(res, 405, { error: "Method not allowed." }); }
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) return sendJson(res, 503, { error: "Stripe billing management is not connected yet." });
  let auth;
  try { auth = await requireUser(req); } catch { return sendJson(res, 503, { error: "Secure account verification is not configured yet." }); }
  if (auth.error) return sendJson(res, auth.status, { error: auth.error });
  const { data: subscription, error } = await auth.supabase.from("subscriptions").select("provider_customer_id")
    .eq("user_id", auth.user.id).eq("provider", "stripe").not("provider_customer_id", "is", null)
    .order("updated_at", { ascending: false }).limit(1).maybeSingle();
  if (error) return sendJson(res, 500, { error: "We couldn't find your billing details." });
  if (!subscription?.provider_customer_id) return sendJson(res, 404, { error: "No Stripe membership was found for this account yet." });
  const params = new URLSearchParams();
  params.set("customer", subscription.provider_customer_id);
  params.set("return_url", allowedSiteOrigin(req) + "/?membership=managed");
  try {
    const response = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST", headers: { Authorization: "Bearer " + secret, "Content-Type": "application/x-www-form-urlencoded" }, body: params.toString()
    });
    const result = await response.json();
    if (!response.ok || !result.url) return sendJson(res, 502, { error: result.error?.message || "Stripe couldn't open billing management." });
    return sendJson(res, 200, { url: result.url });
  } catch { return sendJson(res, 502, { error: "Billing management is temporarily unavailable." }); }
}
