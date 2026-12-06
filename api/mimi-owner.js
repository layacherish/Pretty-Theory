import { timingSafeEqual } from "node:crypto";

const COOKIE = "pretty_mimi_owner";
const COOKIE_MAX_AGE = 60 * 60 * 12;

function safeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function readCookie(header, name) {
  const parts = String(header || "").split(";");
  for (const part of parts) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return "";
}

function setOwnerCookie(res, value, maxAge) {
  res.setHeader("Set-Cookie", value
    ? `${COOKIE}=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`
    : `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("Vary", "Cookie");
  const ownerCode = process.env.MIMI_OWNER_ACCESS_CODE;
  if (!ownerCode) return res.status(503).json({ error: "Private owner access is not configured for this preview." });

  if (req.method === "GET") {
    const cookie = readCookie(req.headers.cookie, COOKIE);
    return res.status(200).json({ owner: safeEqual(cookie, ownerCode) });
  }

  if (req.method === "POST") {
    const supplied = req.body && typeof req.body.code === "string" ? req.body.code : "";
    if (!safeEqual(supplied, ownerCode)) {
      return res.status(401).json({ error: "That access code did not work. Please try again." });
    }
    setOwnerCookie(res, ownerCode, COOKIE_MAX_AGE);
    return res.status(200).json({ owner: true });
  }

  if (req.method === "DELETE") {
    setOwnerCookie(res, "", 0);
    return res.status(200).json({ owner: false });
  }

  res.setHeader("Allow", "GET, POST, DELETE");
  return res.status(405).json({ error: "Method not allowed." });
}
