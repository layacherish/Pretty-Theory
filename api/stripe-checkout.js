import { timingSafeEqual } from "node:crypto";
import { allowedSiteOrigin, requireUser, sendJson } from "../lib/server-auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return sendJson(res, 405, { error: "Method not allowed." }); }
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) return sendJson(res, 503, { error: "VIP checkout is being prepared. Stripe still needs to be connected by the Pretty Theory owner." });
  let auth;
  try { auth = await requireUser(req); } catch { return sendJson(res, 503, { error: "Secure account verification is not configured yet." }); }
  if (auth.error) return sendJson(res, auth.status, { error: auth.error });
  const { supabase, user } = auth;
  if (!user.email) return sendJson(res, 400, { error: "Add an email address to your account before starting VIP." });

  const { data: existing, error: lookupError } = await supabase.from("subscriptions")
    .select("status,provider_customer_id").eq("user_id", user.id).eq("plan", "vip")
    .in("status", ["active", "trialing", "past_due"]).order("updated_at", { ascending: false }).limit(1).maybeSingle();
  if (lookupError) return sendJson(res, 500, { error: "We couldn't check your membership status. Please try again." });
  if (existing) return sendJson(res, 409, { error: "You already have a VIP membership. Use Manage membership to update billing or cancel." });

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const expectedInviteCode = String(process.env.PRETTY_THEORY_VIP_INVITE_CODE || "");
  const suppliedInviteCode = String(body.promoCode || "").trim().toUpperCase();
  const expectedInviteBuffer = Buffer.from(expectedInviteCode.toUpperCase());
  const suppliedInviteBuffer = Buffer.from(suppliedInviteCode);
  const inviteOffer = !!expectedInviteCode && suppliedInviteBuffer.length === expectedInviteBuffer.length && timingSafeEqual(suppliedInviteBuffer, expectedInviteBuffer);
  const params = new URLSearchParams();
  params.set("mode", "subscription");
  params.set("customer_email", user.email);
  params.set("client_reference_id", user.id);
  params.set("line_items[0][price_data][currency]", "usd");
  params.set("line_items[0][price_data][unit_amount]", "1099");
  params.set("line_items[0][price_data][recurring][interval]", "month");
  params.set("line_items[0][price_data][product_data][name]", "Pretty Theory VIP");
  params.set("line_items[0][price_data][product_data][description]", "Monthly access to Pretty Theory VIP beauty features.");
  params.set("metadata[supabase_user_id]", user.id);
  params.set("metadata[plan]", "vip");
  params.set("subscription_data[metadata][supabase_user_id]", user.id);
  params.set("subscription_data[metadata][plan]", "vip");
  if (inviteOffer) {
    const coupon = process.env.STRIPE_VIP_50_COUPON_ID;
    if (!coupon) return sendJson(res, 503, { error: "The VIP invitation is not active yet. The owner still needs to finish the Stripe promotion setup." });
    params.set("subscription_data[trial_period_days]", "90");
    params.set("discounts[0][coupon]", coupon);
    params.set("metadata[offer]", "private-vip-invite");
    params.set("subscription_data[metadata][offer]", "private-vip-invite");
  }
  const origin = allowedSiteOrigin(req);
  params.set("success_url", origin + "/?membership=success");
  params.set("cancel_url", origin + (inviteOffer ? "/vip-invite?membership=cancelled" : "/?membership=cancelled"));
  try {
    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: "Bearer " + secret, "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString()
    });
    const result = await response.json();
    if (!response.ok || !result.url) return sendJson(res, 502, { error: result.error?.message || "Stripe couldn't start checkout. Please try again later." });
    return sendJson(res, 200, { url: result.url });
  } catch {
    return sendJson(res, 502, { error: "Secure checkout is temporarily unavailable. Please try again." });
  }
}
