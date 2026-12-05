export default async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "Method not allowed." }); }
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "AI matching is not connected yet. Add OPENAI_API_KEY in Vercel Environment Variables and redeploy." });
  const { image } = req.body || {};
  if (typeof image !== "string" || !/^data:image\/(png|jpeg|webp);base64,/.test(image) || image.length > 4_200_000) return res.status(400).json({ error: "Upload a PNG, JPG, or WEBP photo under 5 MB." });
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "gpt-6.2-astra",
        input: [{ role: "user", content: [
          { type: "input_text", text: "You are a cautious makeup shade-matching assistant. From this image, offer only a tentative cosmetic foundation shade direction: approximate depth family (fair/light/light-medium/medium/tan/deep/rich-deep) and possible undertone (warm/cool/neutral/olive/unclear). Explain that lighting, camera white balance, exposure, and surrounding colors can distort results. Do not infer race, ethnicity, identity, age, or health. Do not name an exact foundation shade or brand shade number. Tell the user to swatch 2-3 neighboring shades on the jaw/neck in natural daylight and let them dry before choosing. If image quality or lighting is poor, say no reliable estimate can be made. Keep under 100 words." },
          { type: "input_image", image_url: image, detail: "high" }
        ] }]
      })
    });
    const data = await response.json();
    if (!response.ok) return res.status(502).json({ error: "Shade matching is unavailable right now. Please try again." });
    const analysis = (data.output || []).flatMap(item => item.content || []).filter(item => item.type === "output_text").map(item => item.text).join("\n").trim();
    return analysis ? res.status(200).json({ analysis }) : res.status(502).json({ error: "No shade guidance was returned." });
  } catch (error) { return res.status(500).json({ error: "Something went wrong. Please try again." }); }
}
