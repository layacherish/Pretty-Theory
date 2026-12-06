import { requireUser, sendJson } from "../lib/server-auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  let auth;
  try { auth = await requireUser(req); } catch { return sendJson(res,503,{error:"Secure account verification is not configured yet."}); }
  if (auth.error) return sendJson(res,auth.status,{error:auth.error});
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "The AI service is not connected yet. Add OPENAI_API_KEY to the Vercel project's Environment Variables, then redeploy." });
  }
  const { image, skinFeel = "Not sure yet", concerns = [], budget = "Under $25" } = req.body || {};
  if (typeof image !== "string" || !/^data:image\/(png|jpeg|webp);base64,/.test(image)) {
    return res.status(400).json({ error: "Please upload a PNG, JPG, or WEBP image." });
  }
  if (image.length > 4_200_000) {
    return res.status(413).json({ error: "That image is too large. Please choose one under 5 MB." });
  }
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "gpt-6.2-astra",
        input: [{
          role: "user",
          content: [
            {
              type: "input_text",
              text: `You are Pretty Theory's cautious cosmetic skincare education assistant. Describe only visible, non-diagnostic surface observations such as apparent shine, visible dryness/flaking, or visible redness, and clearly state uncertainty and photo limitations. Do not diagnose or claim to detect acne, rosacea, eczema, infection, skin cancer, or any medical condition. Do not infer identity, age, ethnicity, health status, or make attractiveness judgments. Do not infer exact skin type from the photo. Use the user's self-reported skin feel: ${String(skinFeel).slice(0,80)}; concerns: ${Array.isArray(concerns) ? concerns.slice(0,8).join(", ") : ""}; budget: ${String(budget).slice(0,40)}. Give: (1) cautious visible observations, (2) what the photo cannot tell, (3) a simple low-cost routine direction with cleanser/moisturizer/broad-spectrum SPF 30+, (4) one gentle next step only if appropriate, (5) reminders to patch test and consult a licensed clinician for persistent/painful symptoms. Avoid prescribing treatment or guaranteeing product results. Keep under 180 words.`
            },
            { type: "input_image", image_url: image, detail: "high" }
          ]
        }]
      })
    });
    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status === 401 ? 503 : 502).json({ error: "The AI scan could not run right now. Please try again later." });
    }
    const analysis = (data.output || []).flatMap(item => item.content || []).filter(item => item.type === "output_text").map(item => item.text).join("\n").trim();
    if (!analysis) return res.status(502).json({ error: "The AI scan returned no notes. Please try again." });
    return res.status(200).json({ analysis });
  } catch (error) {
    return res.status(500).json({ error: "Something went wrong while analyzing the photo. Please try again." });
  }
}
