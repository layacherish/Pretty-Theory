export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID || "yj30vwTGJxSHezdAGsv9";
  if (!apiKey) {
    return res.status(503).json({ error: "Mimi's AI voice is not connected yet. Add ELEVENLABS_API_KEY in Vercel and redeploy." });
  }

  const text = req.body && typeof req.body.text === "string" ? req.body.text.trim() : "";
  if (!text || text.length > 3000) {
    return res.status(400).json({ error: "Please provide lesson text under 3,000 characters." });
  }

  try {
    const response = await fetch("https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(voiceId) + "?output_format=mp3_44100_128", {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.36,
          similarity_boost: 0.82,
          style: 0.48,
          use_speaker_boost: true,
          speed: 0.98
        }
      })
    });

    if (!response.ok) {
      return res.status(502).json({ error: "Mimi couldn't create her voice right now. Please try again shortly." });
    }

    const audio = Buffer.from(await response.arrayBuffer());
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Length", String(audio.length));
    return res.status(200).send(audio);
  } catch (_) {
    return res.status(500).json({ error: "Mimi's voice is temporarily unavailable. Please try again." });
  }
}
