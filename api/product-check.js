import { requireUser, sendJson } from "../lib/server-auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "Method not allowed." }); }
  let auth;
  try { auth = await requireUser(req); } catch { return sendJson(res,503,{error:"Secure account verification is not configured yet."}); }
  if (auth.error) return sendJson(res,auth.status,{error:auth.error});
  const [{data:profileRecord},{data:subscription}] = await Promise.all([
    auth.supabase.from("profiles").select("role").eq("id",auth.user.id).maybeSingle(),
    auth.supabase.from("subscriptions").select("status").eq("user_id",auth.user.id).eq("plan","vip").in("status",["active","trialing"]).order("updated_at",{ascending:false}).limit(1).maybeSingle()
  ]);
  const ownerAccess = ["admin","owner"].includes(profileRecord?.role);
  if (!ownerAccess && !subscription) return sendJson(res,403,{error:"Product Check is a VIP feature. Join VIP to unlock it."});
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return sendJson(res,503,{error:"Product Check AI is not connected on this preview yet."});
  const { image, kind, details, profile: userProfile } = req.body || {};
  if (typeof image !== "string" || !/^data:image\/(png|jpeg|webp);base64,/.test(image) || image.length > 4_200_000) return res.status(400).json({ error: "Upload a PNG, JPG, or WEBP image under 3 MB." });
  if (!["Skincare", "Makeup"].includes(kind)) return res.status(400).json({ error: "Choose skincare or makeup." });
  const safeProfile = userProfile && typeof userProfile === "object" ? userProfile : {};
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
    if (!response.ok) return res.status(502).json({ error: "Pretty Check is unavailable right now. Please try again in a little while." });
    const analysis = (data.output || []).flatMap(item => item.content || []).filter(item => item.type === "output_text").map(item => item.text).join("\n").trim();
    return analysis ? res.status(200).json({ analysis }) : res.status(502).json({ error: "Mimi could not read enough from that photo. Try a clearer picture." });
  } catch (_) { return res.status(500).json({ error: "Something went wrong. Please try again." }); }
}
