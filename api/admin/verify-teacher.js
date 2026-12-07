/**
 * Vercel Serverless Function: Admin Teacher Verification & Audit Log
 * Enforces Admin RBAC + CSRF + required decision reason.
 */
import crypto from "crypto";
import { readSessionFromReq, verifyCsrf } from "../_auth.js";
import { getSql, ensureBookingsTable } from "../_db.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const session = readSessionFromReq(req);
  if (!session || session.user?.role !== "admin") {
    return res.status(403).json({ error: "admin_only" });
  }
  if (!verifyCsrf(req, session)) {
    return res.status(403).json({ error: "invalid_csrf" });
  }

  const { teacherId, action = "approved", reason = "" } = req.body || {};
  const cleanTid = String(teacherId || "").trim();
  const cleanReason = String(reason || "").trim().slice(0, 300);
  if (!cleanTid || !["approved", "rejected", "revoked"].includes(action) || !cleanReason) {
    return res.status(400).json({ error: "missing_teacher_or_reason" });
  }

  const newStatus = action === "approved" ? "verified" : action === "rejected" ? "rejected" : "unverified";
  const sql = getSql();
  if (sql) {
    await ensureBookingsTable(sql);
    const logId = "aud_" + crypto.randomBytes(5).toString("hex");
    await sql`
      INSERT INTO verification_audit_log (id, teacher_id, admin_email, action, reason)
      VALUES (${logId}, ${cleanTid}, ${session.user.email}, ${action}, ${cleanReason})
    `;
  }

  return res.status(200).json({ ok: true, teacherId: cleanTid, status: newStatus });
}
