/**
 * Shared Session & CSRF Helper for Vercel Serverless Functions (Zero Duplication)
 */
import crypto from "crypto";

export function getSessionSecret() {
  return process.env.SESSION_SECRET || process.env.DATABASE_URL || "madrasati_vercel_session_key_2026";
}

export function signToken(payloadObj, secret = getSessionSecret()) {
  const data = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifySignedToken(token, secret = getSessionSecret()) {
  if (!token || typeof token !== "string") return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readSessionFromReq(req) {
  const cookieHeader = req.headers.cookie || "";
  const match = cookieHeader.match(/(?:^|;\s*)madrasati_session=([^;]+)/);
  return match ? verifySignedToken(match[1]) : null;
}

export function verifyCsrf(req, session) {
  const headerToken = String(req.headers["x-csrf-token"] || "");
  if (!headerToken || !session?.csrfToken) return false;
  const a = Buffer.from(headerToken);
  const b = Buffer.from(String(session.csrfToken));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function hashPasswordScrypt(password, salt = crypto.randomBytes(16).toString("hex")) {
  const dk = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}$${dk}`;
}

export function verifyPasswordScrypt(password, stored) {
  try {
    const [salt, expectedHex] = String(stored).split("$");
    if (!salt || !expectedHex) return false;
    const dk = crypto.scryptSync(password, salt, 64);
    const exp = Buffer.from(expectedHex, "hex");
    return dk.length === exp.length && crypto.timingSafeEqual(dk, exp);
  } catch {
    return false;
  }
}
