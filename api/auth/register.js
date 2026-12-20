/**
 * Vercel Serverless Function: Secure Gmail Registration with scrypt + Signed OTP Check
 */
import crypto from "crypto";
import { hashPasswordScrypt, sessionUser, signToken, verifySignedToken } from "../_auth.js";
import { cleanPhotoUrl } from "../_photo.js";
import { getSql, ensureBookingsTable } from "../_db.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { name = "", email = "", password = "", otp = "", role = "student", whatsapp = "", isMinor = false, guardianName = "", guardianWhatsapp = "", guardianConsent = false, photoUrl = "", subjectId = "math", levels = [], wilayaCode = 16, priceDzd = 1200, diploma = "" } = req.body || {};
  const cleanName = String(name).trim().slice(0, 80);
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanRole = role === "teacher" ? "teacher" : "student";
  const SUBJECTS = ["math","physics","svt","arabic","french","english","islamic","history","civic","tamazight","philosophy","law","accounting","economics","spanish","german","italian","tech","cs"];
  const teacherSubjects = cleanRole === "teacher" ? [SUBJECTS.includes(subjectId) ? subjectId : "math"] : [];
  const teacherLevels = cleanRole === "teacher" ? [...new Set((Array.isArray(levels) ? levels : []).filter((x) => ["primary","middle","high","bac"].includes(x)))] : [];
  if (cleanRole === "teacher" && !teacherLevels.length) teacherLevels.push("high", "bac");
  const teacherWilaya = Math.max(1, Math.min(58, Number(wilayaCode) || 16));
  const teacherPrice = Math.max(200, Math.min(10000, Number(priceDzd) || 1200));
  const cleanPhoto = cleanPhotoUrl(photoUrl);
  if (cleanPhoto === null) {
    return res.status(400).json({ error: "invalid_photo" });
  }

  if (cleanRole === "student" && isMinor && (!guardianConsent || !String(guardianName).trim() || String(guardianWhatsapp).replace(/\D/g, "").length < 9)) {
    return res.status(400).json({ error: "guardian_consent_required" });
  }
  if (!cleanName || !/^[^\s@]+@gmail\.com$/.test(cleanEmail) || String(password).length < 6) {
    return res.status(400).json({ error: "invalid_input" });
  }

  const cookieHeader = req.headers.cookie || "";
  const otpMatch = cookieHeader.match(/(?:^|;\s*)madrasati_otp=([^;]+)/);
  const otpPayload = otpMatch ? verifySignedToken(otpMatch[1]) : null;
  if (!otpPayload || otpPayload.email !== cleanEmail || otpPayload.otp !== String(otp).trim()) {
    return res.status(400).json({ error: "invalid_otp" });
  }

  const uid = "u_" + crypto.randomBytes(6).toString("hex");
  const sql = getSql();
  if (sql) {
    await ensureBookingsTable(sql);
    const exists = await sql`SELECT id, role FROM users WHERE email = ${cleanEmail} LIMIT 1`;
    if (exists.length > 0) {
      // One email = one fixed role. OTP proved ownership, so tell them which.
      return res.status(409).json({ error: "email_exists", existingRole: exists[0].role === "teacher" ? "teacher" : "student" });
    }
    const pwHash = hashPasswordScrypt(password);
    await sql`
      INSERT INTO users (id, name, email, password_hash, role, whatsapp, photo_url, guardian_name, guardian_whatsapp, guardian_consent_at, teacher_profile_id, teacher_subjects, teacher_levels, teacher_wilaya_code, teacher_diploma, price_individual, price_group)
      VALUES (${uid}, ${cleanName}, ${cleanEmail}, ${pwHash}, ${cleanRole}, ${String(whatsapp).slice(0, 24)}, ${cleanPhoto}, ${isMinor ? String(guardianName).slice(0,80) : ""}, ${isMinor ? String(guardianWhatsapp).slice(0,24) : ""}, ${isMinor && guardianConsent ? new Date().toISOString() : null}, ${cleanRole === "teacher" ? uid : ""}, ${teacherSubjects.join(",")}, ${teacherLevels.join(",")}, ${teacherWilaya}, ${String(diploma).trim().slice(0,160)}, ${teacherPrice}, ${Math.round(teacherPrice * 0.6)})
    `;
  }

  const csrfToken = crypto.randomBytes(16).toString("hex");
  const user = {
    id: uid,
    name: cleanName,
    email: cleanEmail,
    role: cleanRole,
    teacherId: cleanRole === "teacher" ? uid : "",
    whatsapp: String(whatsapp).slice(0, 24),
    photoUrl: cleanPhoto,
    plan: "free",
    monthlyBookingsUsed: 0,
    monthlyBookingLimit: 2,
    children: [{ ar: cleanName, fr: cleanName, en: cleanName }]
  };

  const sessionToken = signToken({ user: sessionUser(user), csrfToken, exp: Date.now() + 86400 * 7 * 1000 });
  if (!sessionToken) return res.status(503).json({ error: "auth_not_configured" });
  res.setHeader("Set-Cookie", [
    `madrasati_session=${sessionToken}; HttpOnly; SameSite=Strict; Secure; Path=/; Max-Age=${86400 * 7}`,
    `madrasati_otp=; HttpOnly; SameSite=Strict; Secure; Path=/; Max-Age=0`
  ]);
  return res.status(201).json({ user, csrfToken });
}
