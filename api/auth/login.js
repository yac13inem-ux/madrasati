/**
 * Vercel Serverless Function: Secure Admin & User Login
 * Sets an HMAC-signed HttpOnly, SameSite=Strict, Secure session cookie.
 */
import crypto from "crypto";

function signSession(payloadObj, secret) {
  const data = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { email = "", password = "" } = req.body || {};
  const cleanEmail = String(email).trim().toLowerCase();
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@gmail.com").trim().toLowerCase();
  const ownerEmail = (process.env.OWNER_GMAIL || "yac13inem@gmail.com").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@2026!";

  if (!cleanEmail || !password) {
    return res.status(400).json({ error: "wrong_credentials" });
  }

  const isAdminMatch =
    (cleanEmail === adminEmail || cleanEmail === ownerEmail) &&
    password.length === adminPassword.length &&
    crypto.timingSafeEqual(Buffer.from(password), Buffer.from(adminPassword));

  if (!isAdminMatch) {
    return res.status(401).json({ error: "wrong_credentials" });
  }

  const secret = process.env.SESSION_SECRET || process.env.DATABASE_URL || "madrasati_vercel_session_key_2026";
  const csrfToken = crypto.randomBytes(16).toString("hex");
  const user = {
    id: "u_admin",
    name: "مشرف المنصة",
    email: cleanEmail,
    role: "admin",
    whatsapp: "",
    photoUrl: "",
    plan: "paid",
    monthlyBookingsUsed: 0,
    monthlyBookingLimit: 999,
    children: []
  };

  const token = signSession({ user, csrfToken, exp: Date.now() + 86400 * 7 * 1000 }, secret);
  res.setHeader(
    "Set-Cookie",
    `madrasati_session=${token}; HttpOnly; SameSite=Strict; Secure; Path=/; Max-Age=${86400 * 7}`
  );
  return res.status(200).json({ user, csrfToken });
}
