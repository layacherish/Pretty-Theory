import { createHmac, timingSafeEqual } from "node:crypto";
import { getSupabaseAdmin, sendJson } from "../lib/server-auth.js";

export const config = { api: { bodyParser: false } };

async function rawBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}
function verifySignature(payload, header, secret) {
  const parts = String(header || "").split(",").map(x => x.trim());
  const timestamp = parts.find(x => x.startsWith("t="))?.slice(2);
  const signatures = parts.filter(x => x.startsWith("v1=")).map(x => x.slice(3));
  if (!timestamp || !signatures.length) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;
  const signed = timestamp + "." + payload.toString("utf8");
  const expected = createHmac("sha256", secret).update(signed, "utf8").digest();
  return signatures.some(value => {
    try { const candidate = Buffer.from(value, "hex"); return candidate.length === expected.length && timingSafeEqual(candidate, expected); }
    catch { return false; }
  });
}
function mappedStatus(status) {
  if (status === "trialing") return "trialing";
  if (status === "active") return "active";
  if (status === "past_due" || status === "unpaid") return "past_due";
  if (status === "canceled") return "canceled";
  return "inactive";
}
async function saveSubscription(admin, subscription, forcedStatus) {
  const subId = typeof subscription === "string" ? subscription : subscription?.id;
  if (!subId) return;
  let sub = typeof subscription === "object" ? subscription : null;
  if (!sub) {
    const key = process.env.STRIPE_SECRET_KEY;
    const response = await fetch("https://api.stripe.com/v1/subscriptions/" + encodeURIComponent(subId), { headers: { Authorization: "Bearer " + key } });
    sub = await response.json();
    if (!response.ok) throw new Error("Could not retrieve Stripe subscription.");
  }
  let userId = sub.metadata?.supabase_user_id || null;
  if (!userId) {
    const { data: existing } = await admin.from("subscriptions").select("user_id").eq("provider_subscription_id", sub.id).maybeSingle();
    userId = existing?.user_id || null;
  }
  if (!userId) return;
  const status = forcedStatus || mappedStatus(sub.status);
  const row = {
    user_id: userId, provider: "stripe", provider_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer?.id || null,
    provider_subscription_id: sub.id, plan: "vip", status,
    current_period_start: sub.current_period_start ? new Date(sub.current_period_start * 1000).toISOString() : null,
    current_period_end: sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null,
    updated_at: new Date().toISOString()
  };
  const { error } = await admin.from("subscriptions").upsert(row, { onConflict: "provider_subscription_id" });
  if (error) throw error;
}

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return sendJson(res, 405, { error: "Method not allowed." }); }
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY) return sendJson(res, 503, { error: "Stripe webhook configuration is incomplete." });
  const payload = await rawBody(req);
  if (!verifySignature(payload, req.headers["stripe-signature"], secret)) return sendJson(res, 400, { error: "Invalid webhook signature." });
  let event;
  try { event = JSON.parse(payload.toString("utf8")); } catch { return sendJson(res, 400, { error: "Invalid event payload." }); }
  let admin;
  try { admin = getSupabaseAdmin(); } catch { return sendJson(res, 503, { error: "Subscription database is not configured." }); }
  try {
    const object = event.data?.object || {};
    if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated") {
      await saveSubscription(admin, object);
    } else if (event.type === "customer.subscription.deleted") {
      await saveSubscription(admin, object, "canceled");
    } else if (event.type === "invoice.payment_failed" && object.subscription) {
      await saveSubscription(admin, object.subscription, "past_due");
    } else if (event.type === "invoice.paid" && object.subscription) {
      await saveSubscription(admin, object.subscription, "active");
    } else if (event.type === "checkout.session.completed" && object.subscription) {
      await saveSubscription(admin, object.subscription);
    }
    await admin.from("stripe_webhook_events").upsert({ event_id: event.id, event_type: event.type }, { onConflict: "event_id", ignoreDuplicates: true });
    return sendJson(res, 200, { received: true });
  } catch {
    return sendJson(res, 500, { error: "Webhook processing failed. Stripe can retry this event." });
  }
}
