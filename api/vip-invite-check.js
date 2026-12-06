import { timingSafeEqual } from "node:crypto";
import { requireUser, sendJson } from "../lib/server-auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed." });
  }
  let auth;
  try { auth = await requireUser(req); }
  catch { return sendJson(res, 503, { error: "Secure account verification is not configured yet." }); }
  if (auth.error) return sendJson(res, auth.status, { error: auth.error });

  const expected = String(process.env.PRETTY_THEORY_VIP_INVITE_CODE || "");
  const supplied = String(req.body?.code || "").trim().toUpperCase();
  if (!expected) return sendJson(res, 503, { error: "Private VIP invitations are being prepared. Please check back soon." });
  const expectedBuffer = Buffer.from(expected.toUpperCase());
  const suppliedBuffer = Buffer.from(supplied);
  const valid = suppliedBuffer.length === expectedBuffer.length && timingSafeEqual(suppliedBuffer, expectedBuffer);
  if (!valid) return sendJson(res, 403, { error: "That invitation code isn't valid. Check the code Mimi sent you and try again." });
  return sendJson(res, 200, { valid: true, offer: { trialMonths: 3, discountPercent: 50, monthlyPriceAfterTrial: 5.50 } });
}
