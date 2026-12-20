/**
 * Vercel Serverless Function: Secure Admin & User Login (uses shared api/_auth.js)
 */
import crypto from "crypto";
import { sessionUser, signToken, verifyAdminCredentials, verifyPasswordScrypt } from "../_auth.js";
import { cleanPhotoUrl } from "../_photo.js";
import { getSql, ensureBookingsTable } from "../_db.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { email = "", password = "" } = req.body || {};
  const cleanEmail = String(email).trim().toLowerCase();

  if (!cleanEmail || !password) {
    return res.status(400).json({ error: "wrong_credentials" });
  }

  let matchedUser = null;
  const sql = getSql();
  if (sql) {
    await ensureBookingsTable(sql);
    const rows = await sql`SELECT id, name, email, password_hash, role, whatsapp, photo_url, teacher_profile_id FROM users WHERE email = ${cleanEmail} LIMIT 1`;
    if (rows.length > 0 && verifyPasswordScrypt(password, rows[0].password_hash)) {
      const r = rows[0];
      matchedUser = {
        id: r.id,
        name: r.name,
        email: r.email,
        role: r.role === "teacher" ? "teacher" : "student",
        teacherId: r.role === "teacher" ? (r.teacher_profile_id || r.id) : "",
        whatsapp: r.whatsapp || "",
        photoUrl: cleanPhotoUrl(r.photo_url, { allowGoogleHttps: true }) || "",
        plan: "free",
        monthlyBookingsUsed: 0,
        monthlyBookingLimit: 2,
        children: [{ ar: r.name, fr: r.name, en: r.name }]
      };
    }
  }

  if (!matchedUser) {
    const isAdminMatch = verifyAdminCredentials(cleanEmail, password);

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
  const token = signToken({ user: sessionUser(matchedUser), csrfToken, exp: Date.now() + 86400 * 7 * 1000 });
  if (!token) return res.status(503).json({ error: "auth_not_configured" });
  res.setHeader(
    "Set-Cookie",
    `madrasati_session=${token}; HttpOnly; SameSite=Strict; Secure; Path=/; Max-Age=${86400 * 7}`
  );
  return res.status(200).json({ user: matchedUser, csrfToken });
}
