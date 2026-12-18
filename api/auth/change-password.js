/**
 * Vercel Serverless Function: Change Password
 * Enforces authenticated session, CSRF token, and current password verification.
 */
import { hashPasswordScrypt, readSessionFromReq, verifyAdminCredentials, verifyCsrf, verifyPasswordScrypt } from "../_auth.js";
import { getSql, ensureBookingsTable } from "../_db.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const session = readSessionFromReq(req);
  if (!session?.user) {
    return res.status(401).json({ error: "unauthorized" });
  }
  if (!verifyCsrf(req, session)) {
    return res.status(403).json({ error: "invalid_csrf" });
  }

  const { oldPassword = "", newPassword = "" } = req.body || {};
  if (String(newPassword).length < 10) {
    return res.status(400).json({ error: "invalid_password" });
  }

  let currentValid = false;

  const sql = getSql();
  if (sql) {
    await ensureBookingsTable(sql);
    const rows = await sql`SELECT password_hash FROM users WHERE id = ${session.user.id} LIMIT 1`;
    if (rows.length > 0) {
      currentValid = verifyPasswordScrypt(oldPassword, rows[0].password_hash);
    }
  }

  if (!currentValid && session.user.role === "admin") {
    currentValid = verifyAdminCredentials(session.user.email, oldPassword);
    // Env-admin password rotation is done in server env, never via DB/UI.
    if (currentValid) return res.status(400).json({ error: "admin_password_managed_in_env" });
  }

  if (!currentValid) {
    return res.status(401).json({ error: "wrong_current_password" });
  }

  if (sql) {
    const newHash = hashPasswordScrypt(newPassword);
    await sql`UPDATE users SET password_hash = ${newHash} WHERE id = ${session.user.id}`;
  }

  return res.status(200).json({ ok: true });
}
