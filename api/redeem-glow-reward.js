import { requireUser, sendJson } from "../lib/server-auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return sendJson(res, 405, { error: "Method not allowed." }); }
  let auth;
  try { auth = await requireUser(req); } catch { return sendJson(res, 503, { error: "Secure account verification is not configured yet." }); }
  if (auth.error) return sendJson(res, auth.status, { error: auth.error });
  const rewardId = String(req.body?.rewardId || "");
  const { data, error } = await auth.admin.rpc("redeem_glow_reward", { p_user_id: auth.user.id, p_reward_id: rewardId });
  if (error) return sendJson(res, 400, { error: error.message?.includes("enough") ? "You don't have enough Glow Points for that reward yet." : "That reward couldn't be redeemed. Please try again." });
  return sendJson(res, 200, { redemption: data });
}
