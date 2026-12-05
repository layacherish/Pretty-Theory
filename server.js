import http from "node:http";
import fs from "node:fs";
import path from "node:path";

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

const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;

  if (pathname === "/health") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    return res.end("ok");
  }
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
