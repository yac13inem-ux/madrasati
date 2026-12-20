/**
 * Shared Session & CSRF Helper for Vercel Serverless Functions (Zero Duplication)
 */
import crypto from "crypto";

export function getSessionSecret() {
  // Fail closed: never fall back to a secret published in source code.
  // DATABASE_URL remains a server-only fallback for existing deployments;
  // a dedicated SESSION_SECRET is preferred and should be rotated separately.
  return process.env.SESSION_SECRET || process.env.DATABASE_URL || "";
}

export function signToken(payloadObj, secret = getSessionSecret()) {
  if (!secret) return null;
  const data = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifySignedToken(token, secret = getSessionSecret()) {
  if (!secret || !token || typeof token !== "string") return null;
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

// Profile photos can be tens of KB as data URLs. They belong in the
// database, never in the signed session cookie: a cookie that large is
// rejected by browsers and would break sign-in. Bootstrap re-reads the
// current photo from the users table on every load.
export function sessionUser(user) {
  return { ...user, photoUrl: "" };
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

/**
 * Environment-configured platform admin. There is intentionally no default
 * email or password in source control. Configure in Vercel/server env:
 *   ADMIN_EMAIL, ADMIN_PASSWORD_HASH (preferred, scrypt "salt$hash")
 * ADMIN_PASSWORD is accepted only as a server-side env secret for migration.
 */
export function getAdminEmail() {
  return String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
}

export function isAdminConfigured() {
  return Boolean(getAdminEmail() && (process.env.ADMIN_PASSWORD_HASH || process.env.ADMIN_PASSWORD));
}

export function verifyAdminCredentials(email, password) {
  const adminEmail = getAdminEmail();
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!adminEmail || cleanEmail !== adminEmail || !password) return false;
  if (process.env.ADMIN_PASSWORD_HASH) {
    return verifyPasswordScrypt(String(password), process.env.ADMIN_PASSWORD_HASH);
  }
  const expected = String(process.env.ADMIN_PASSWORD || "");
  if (!expected) return false;
  const a = Buffer.from(String(password));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function requireAdmin(req, res) {
  const session = readSessionFromReq(req);
  if (!session?.user || session.user.role !== "admin" || session.user.id !== "u_admin") {
    res.status(403).json({ error: "admin_only" });
    return null;
  }
  if (!verifyCsrf(req, session)) {
    res.status(403).json({ error: "invalid_csrf" });
    return null;
  }
  return session;
}
