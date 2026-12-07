/**
 * Vercel Serverless Function: Secure Admin & User Login (uses shared api/_auth.js)
 */
import crypto from "crypto";
import { signToken, verifyPasswordScrypt } from "../_auth.js";
import { getSql, ensureBookingsTable } from "../_db.js";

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

  let matchedUser = null;
  const sql = getSql();
  if (sql) {
    await ensureBookingsTable(sql);
    const rows = await sql`SELECT * FROM users WHERE email = ${cleanEmail} LIMIT 1`;
    if (rows.length > 0 && verifyPasswordScrypt(password, rows[0].password_hash)) {
      const r = rows[0];
      matchedUser = {
        id: r.id,
        name: r.name,
        email: r.email,
        role: r.role,
        whatsapp: r.whatsapp || "",
        photoUrl: "",
        plan: "free",
        monthlyBookingsUsed: 0,
        monthlyBookingLimit: 2,
        children: [{ ar: r.name, fr: r.name, en: r.name }]
      };
    }
  }

  if (!matchedUser) {
    const isAdminMatch =
      (cleanEmail === adminEmail || cleanEmail === ownerEmail) &&
      password.length === adminPassword.length &&
      crypto.timingSafeEqual(Buffer.from(password), Buffer.from(adminPassword));

    if (!isAdminMatch) {
      return res.status(401).json({ error: "wrong_credentials" });
    }
    matchedUser = {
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
  }

  const csrfToken = crypto.randomBytes(16).toString("hex");
  const token = signToken({ user: matchedUser, csrfToken, exp: Date.now() + 86400 * 7 * 1000 });
  res.setHeader(
    "Set-Cookie",
    `madrasati_session=${token}; HttpOnly; SameSite=Strict; Secure; Path=/; Max-Age=${86400 * 7}`
  );
  return res.status(200).json({ user: matchedUser, csrfToken });
}
