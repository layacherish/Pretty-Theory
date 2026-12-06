import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const PORT = Number(process.env.PORT || 3000);
const DIST = path.resolve(process.cwd(), "dist");

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg"
};

function sendJson(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(payload));
}

async function readJson(req, maxBytes = 5_500_000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error("Request is too large."), { statusCode: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw Object.assign(new Error("Please send valid JSON."), { statusCode: 400 });
  }
}

async function handleProductCheck(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed." });
  }
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return sendJson(res, 503, { error: "Pretty Check AI is not connected yet. Add OPENAI_API_KEY in Railway Variables." });

  let body;
  try { body = await readJson(req); }
  catch (error) { return sendJson(res, error.statusCode || 400, { error: error.message }); }

  const { image, kind, details, profile } = body || {};
  if (typeof image !== "string" || !/^data:image\/(png|jpeg|webp);base64,/.test(image) || image.length > 4_200_000) {
    return sendJson(res, 400, { error: "Upload a PNG, JPG, or WEBP image under 3 MB." });
  }
  if (!["Skincare", "Makeup"].includes(kind)) return sendJson(res, 400, { error: "Choose skincare or makeup." });

  const safeProfile = profile && typeof profile === "object" ? profile : {};
  const prompt = kind === "Skincare"
    ? "You are Pretty Theory’s careful beauty product helper. Read only what is visible in the uploaded product photo and user details. Identify the product if possible, explain in plain, friendly language what it is for, and assess whether the visible ingredients appear to fit the user’s stated skin type and concerns. Point out ingredients that may irritate some people, but do not call an ingredient universally bad or diagnose a skin condition. If the ingredient list is missing, blurry, or incomplete, say you cannot reliably assess the formula and ask for a clear ingredient-list photo. Give a simple verdict: Looks like a possible match, Use with care, or Not enough information. Explain why in short bullets. Keep under 180 words."
    : "You are Pretty Theory’s careful makeup shade helper. Identify the visible product and shade name or number if possible. Compare the shade information with the user’s stated complexion depth and undertone, and say whether it may be a close match, a possible mismatch, or if there is not enough information. Do not infer race, ethnicity, identity, age, or health. Do not claim certainty from packaging alone. Explain that swatching in natural daylight is the best check. If the shade name or number is not visible, ask for it. Keep under 150 words.";

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        input: [{ role: "user", content: [
          { type: "input_text", text: prompt + "\nProduct type: " + kind + "\nUser details: " + String(details || "").slice(0, 1200) + "\nSkin profile: " + JSON.stringify(safeProfile).slice(0, 1200) + "\nUse simple words. Be honest when the photo does not show enough information." },
          { type: "input_image", image_url: image, detail: "high" }
        ] }]
      })
    });
    const data = await response.json();
    if (!response.ok) return sendJson(res, 502, { error: "Pretty Check is unavailable right now. Please try again in a little while." });
    const analysis = (data.output || []).flatMap(item => item.content || []).filter(item => item.type === "output_text").map(item => item.text).join("\n").trim();
    return analysis ? sendJson(res, 200, { analysis }) : sendJson(res, 502, { error: "Mimi could not read enough from that photo. Try a clearer picture." });
  } catch {
    return sendJson(res, 500, { error: "Something went wrong. Please try again." });
  }
}

async function handleMimiVoice(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed." });
  }
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID || "yj30vwTGJxSHezdAGsv9";
  if (!apiKey) return sendJson(res, 503, { error: "Mimi's AI voice is not connected yet. Add ELEVENLABS_API_KEY in Railway Variables." });

  let body;
  try { body = await readJson(req, 100_000); }
  catch (error) { return sendJson(res, error.statusCode || 400, { error: error.message }); }

  const text = body && typeof body.text === "string" ? body.text.trim() : "";
  if (!text || text.length > 3000) return sendJson(res, 400, { error: "Please provide lesson text under 3,000 characters." });

  try {
    const response = await fetch("https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(voiceId) + "?output_format=mp3_44100_128", {
      method: "POST",
      headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: { stability: 0.36, similarity_boost: 0.82, style: 0.48, use_speaker_boost: true, speed: 0.98 }
      })
    });
    if (!response.ok) return sendJson(res, 502, { error: "Mimi couldn't create her voice right now. Please try again shortly." });
    const audio = Buffer.from(await response.arrayBuffer());
    res.writeHead(200, { "Content-Type": "audio/mpeg", "Cache-Control": "no-store", "Content-Length": String(audio.length) });
    return res.end(audio);
  } catch {
    return sendJson(res, 500, { error: "Mimi's voice is temporarily unavailable. Please try again." });
  }
}

async function readRawBody(req, maxBytes = 1_000_000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error("Request is too large."), { statusCode: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function stripeHeaders() {
  return { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" };
}

async function handleStripeCheckout(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed." });
  }
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const supabaseUrl = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!stripeKey || !supabaseUrl || !anonKey) return sendJson(res, 503, { error: "Membership checkout is not configured yet." });

  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token || token === req.headers.authorization) return sendJson(res, 401, { error: "Please sign in before choosing a membership." });

  let userResponse;
  try {
    userResponse = await fetch(supabaseUrl.replace(/\/$/, "") + "/auth/v1/user", {
      headers: { apikey: anonKey, Authorization: "Bearer " + token }
    });
  } catch { return sendJson(res, 502, { error: "We couldn't verify your account. Please try again." }); }
  if (!userResponse.ok) return sendJson(res, 401, { error: "Your sign-in has expired. Please sign in again." });
  const user = await userResponse.json();

  let body;
  try { body = await readJson(req, 20_000); }
  catch (error) { return sendJson(res, error.statusCode || 400, { error: error.message }); }
  const plan = body && body.plan === "vip" ? "vip" : body && body.plan === "plus" ? "plus" : "";
  const price = plan === "vip" ? process.env.STRIPE_PRICE_VIP : plan === "plus" ? process.env.STRIPE_PRICE_PLUS : "";
  if (!plan || !price || !/^price_/.test(price)) return sendJson(res, 400, { error: "That membership price is not configured." });

  const promoCode = String(body?.promoCode || "").trim().toUpperCase();
  if (promoCode && (plan !== "vip" || promoCode !== "PRETTYVIP")) {
    return sendJson(res, 400, { error: "That promo code isn't valid for this membership." });
  }
  let prettyVipPromotionId = "";
  if (promoCode === "PRETTYVIP") {
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceKey) return sendJson(res, 503, { error: "VIP offer eligibility is not configured yet. Please try again later." });
    try {
      const priorVipUrl = supabaseUrl.replace(/\/$/, "") + "/rest/v1/subscriptions?select=provider_subscription_id&user_id=eq." + encodeURIComponent(user.id) + "&plan=eq.vip&limit=1";
      const priorVipResponse = await fetch(priorVipUrl, { headers: { apikey: serviceKey, Authorization: "Bearer " + serviceKey } });
      if (!priorVipResponse.ok) return sendJson(res, 503, { error: "We couldn't verify VIP offer eligibility. Please try again later." });
      const priorVipRows = await priorVipResponse.json();
      if (Array.isArray(priorVipRows) && priorVipRows.length) {
        return sendJson(res, 409, { error: "PRETTYVIP is for first-time VIP subscribers only." });
      }
      const promoUrl = "https://api.stripe.com/v1/promotion_codes?active=true&code=PRETTYVIP&limit=100&expand[]=data.promotion.coupon";
      const promoResponse = await fetch(promoUrl, { headers: { Authorization: "Bearer " + stripeKey } });
      const promoData = await promoResponse.json();
      if (!promoResponse.ok) return sendJson(res, 502, { error: "We couldn't verify PRETTYVIP with Stripe. Please try again." });
      const promotion = (promoData.data || []).find(item => String(item.code || "").toUpperCase() === "PRETTYVIP" && item.active);
      let coupon = promotion?.promotion?.type === "coupon" ? promotion.promotion.coupon : promotion?.coupon;
      if (typeof coupon === "string") {
        const couponResponse = await fetch("https://api.stripe.com/v1/coupons/" + encodeURIComponent(coupon), { headers: { Authorization: "Bearer " + stripeKey } });
        if (!couponResponse.ok) return sendJson(res, 502, { error: "We couldn't verify the PRETTYVIP discount. Please try again." });
        coupon = await couponResponse.json();
      }
      if (!promotion || !coupon || typeof coupon !== "object" || Number(coupon.percent_off) !== 50 || coupon.duration !== "forever") {
        return sendJson(res, 400, { error: "PRETTYVIP isn't configured with the correct VIP offer yet." });
      }
      prettyVipPromotionId = promotion.id;
    } catch {
      return sendJson(res, 502, { error: "We couldn't verify PRETTYVIP right now. Please try again." });
    }
  }

  const origin = String(req.headers.origin || "");
  const allowedOrigins = new Set(["https://prettytheory.me", "https://www.prettytheory.me", "https://pretty-theory-preview-production.up.railway.app"]);
  if (!allowedOrigins.has(origin)) return sendJson(res, 403, { error: "This checkout request came from an unrecognized site." });

  const params = new URLSearchParams();
  params.set("mode", "subscription");
  params.set("line_items[0][price]", price);
  params.set("line_items[0][quantity]", "1");
  params.set("success_url", origin + "/?membership=success&session_id={CHECKOUT_SESSION_ID}");
  params.set("cancel_url", origin + "/?membership=cancelled");
  params.set("client_reference_id", user.id);
  params.set("customer_email", user.email || "");
  params.set("metadata[user_id]", user.id);
  params.set("metadata[plan]", plan);
  params.set("subscription_data[metadata][user_id]", user.id);
  params.set("subscription_data[metadata][plan]", plan);
  if (prettyVipPromotionId) {
    params.set("discounts[0][promotion_code]", prettyVipPromotionId);
    const trialEnd = new Date();
    const originalDay = trialEnd.getUTCDate();
    trialEnd.setUTCDate(1);
    trialEnd.setUTCMonth(trialEnd.getUTCMonth() + 3);
    const lastDay = new Date(Date.UTC(trialEnd.getUTCFullYear(), trialEnd.getUTCMonth() + 1, 0)).getUTCDate();
    trialEnd.setUTCDate(Math.min(originalDay, lastDay));
    params.set("subscription_data[trial_end]", String(Math.floor(trialEnd.getTime() / 1000)));
    params.set("metadata[promo_code]", "PRETTYVIP");
    params.set("subscription_data[metadata][promo_code]", "PRETTYVIP");
  } else if (plan === "vip") {
    params.set("allow_promotion_codes", "false");
  }

  try {
    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: stripeHeaders(), body: params });
    const data = await response.json();
    if (!response.ok || !data.url) {
      console.error("Stripe checkout API error", { status: response.status, type: data.error?.type || null, code: data.error?.code || null, param: data.error?.param || null, message: data.error?.message || "No checkout URL returned" });
      return sendJson(res, 502, { error: "Stripe couldn't start checkout. Please try again." });
    }
    return sendJson(res, 200, { url: data.url });
  } catch {
    return sendJson(res, 502, { error: "Stripe checkout is temporarily unavailable." });
  }
}

function verifyStripeSignature(rawBody, signatureHeader, secret) {
  if (!signatureHeader || !secret) return false;
  const parts = signatureHeader.split(",").map(part => part.split("="));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  const signatures = parts.filter(([key]) => key === "v1").map(([, value]) => value);
  if (!timestamp || !/^\d+$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const expected = crypto.createHmac("sha256", secret).update(timestamp + "." + rawBody.toString("utf8")).digest("hex");
  return signatures.some(value => {
    try {
      const a = Buffer.from(value, "hex"), b = Buffer.from(expected, "hex");
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    } catch { return false; }
  });
}

async function handleStripeWebhook(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed." });
  }
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const supabaseUrl = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || !stripeKey || !supabaseUrl || !serviceKey) return sendJson(res, 503, { error: "Webhook is not configured." });

  let rawBody;
  try { rawBody = await readRawBody(req); }
  catch (error) { return sendJson(res, error.statusCode || 400, { error: error.message }); }
  if (!verifyStripeSignature(rawBody, req.headers["stripe-signature"], secret)) return sendJson(res, 400, { error: "Invalid Stripe signature." });

  let event;
  try { event = JSON.parse(rawBody.toString("utf8")); }
  catch { return sendJson(res, 400, { error: "Invalid event payload." }); }
  const supported = ["checkout.session.completed", "customer.subscription.updated", "customer.subscription.deleted"];
  if (!supported.includes(event.type)) return sendJson(res, 200, { received: true });

  try {
    let subscription = event.data.object;
    if (event.type === "checkout.session.completed") {
      const subscriptionId = typeof subscription.subscription === "string" ? subscription.subscription : subscription.subscription?.id;
      if (!subscriptionId) return sendJson(res, 200, { received: true });
      const response = await fetch("https://api.stripe.com/v1/subscriptions/" + encodeURIComponent(subscriptionId), { headers: { Authorization: "Bearer " + stripeKey } });
      if (!response.ok) return sendJson(res, 502, { error: "Could not retrieve the new subscription from Stripe." });
      subscription = await response.json();
    }

    const userId = subscription.metadata?.user_id;
    const plan = subscription.metadata?.plan;
    if (!userId || !["plus", "vip"].includes(plan)) return sendJson(res, 400, { error: "Subscription is missing its member or plan metadata." });
    const item = subscription.items?.data?.[0];
    const periodStart = subscription.current_period_start || item?.current_period_start || null;
    const periodEnd = subscription.current_period_end || item?.current_period_end || null;
    const row = {
      user_id: userId,
      provider: "stripe",
      provider_customer_id: typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id,
      provider_subscription_id: subscription.id,
      plan,
      status: subscription.status,
      current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      updated_at: new Date().toISOString()
    };
    const response = await fetch(supabaseUrl.replace(/\/$/, "") + "/rest/v1/subscriptions?on_conflict=provider_subscription_id", {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: "Bearer " + serviceKey, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(row)
    });
    if (!response.ok) return sendJson(res, 502, { error: "Could not sync the subscription to the member account." });
    return sendJson(res, 200, { received: true });
  } catch {
    return sendJson(res, 500, { error: "Webhook processing failed. Stripe can retry this event." });
  }
}

const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;

  if (pathname === "/health") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    return res.end("ok");
  }
  if (pathname === "/api/stripe/create-checkout") return handleStripeCheckout(req, res);
  if (pathname === "/api/stripe/webhook") return handleStripeWebhook(req, res);
  if (pathname === "/api/product-check") return handleProductCheck(req, res);
  if (pathname === "/api/mimi-voice") return handleMimiVoice(req, res);

  let requestedPath;
  try { requestedPath = decodeURIComponent(pathname); }
  catch { res.writeHead(400); return res.end("Bad request"); }

  const safePath = path.resolve(DIST, "." + requestedPath);
  if (safePath !== DIST && !safePath.startsWith(DIST + path.sep)) {
    res.writeHead(403); return res.end("Forbidden");
  }

  let filePath = safePath;
  try {
    const stat = await fs.promises.stat(filePath);
    if (stat.isDirectory()) filePath = path.join(filePath, "index.html");
    await fs.promises.access(filePath, fs.constants.R_OK);
  } catch {
    filePath = path.join(DIST, "index.html");
  }

  try {
    const data = await fs.promises.readFile(filePath);
    res.writeHead(200, {
      "Content-Type": mimeTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": filePath.includes(path.sep + "assets" + path.sep) ? "public, max-age=31536000, immutable" : "no-cache"
    });
    res.end(data);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Pretty Theory web server listening on ${PORT}`);
});
