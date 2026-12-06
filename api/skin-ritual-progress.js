import { requireUser, sendJson } from "../lib/server-auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return sendJson(res, 405, { error: "Method not allowed." }); }
  let auth;
  try { auth = await requireUser(req); } catch { return sendJson(res, 503, { error: "Secure account verification is not configured yet." }); }
  if (auth.error) return sendJson(res, auth.status, { error: auth.error });
  const tasks = Array.isArray(req.body?.completedTasks) ? req.body.completedTasks : [];
  const allowed = ["AM glow", "Your skin's mood", "PM reset"];
  if (tasks.some(t => !allowed.includes(t))) return sendJson(res, 400, { error: "That ritual step isn't recognized." });
  const { data, error } = await auth.admin.rpc("complete_skin_ritual", {
    p_user_id: auth.user.id,
    p_completed_tasks: tasks,
    p_quiz_correct: req.body?.quizCorrect === true
  });
  if (error) return sendJson(res, 400, { error: "We couldn't save your Skin Rituals progress. Please try again." });
  return sendJson(res, 200, { progress: data });
}
