/**
 * Vercel Serverless Function: Admin 24h Receipt Review (Approve / Reject)
 * Only Admin can approve or reject BaridiMob / CCP receipts.
 */
import { requireAdmin } from "../_auth.js";
import { getSql, ensureBookingsTable } from "../_db.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const session = requireAdmin(req, res);
  if (!session) return;

  const { receiptId = "", action = "approved", note = "", bookingId = "" } = req.body || {};
  if (action === "resolve_complaint") {
    const sql0 = getSql();
    if (sql0) { await ensureBookingsTable(sql0); await sql0`UPDATE bookings SET complaint_status='resolved' WHERE id=${String(bookingId).slice(0,40)}`; }
    return res.status(200).json({ ok: true, bookingId, status: "resolved" });
  }
  const cleanId = String(receiptId).trim();
  if (!cleanId || !["approved", "rejected"].includes(action)) {
    return res.status(400).json({ error: "invalid_input" });
  }

  const sql = getSql();
  if (sql) {
    await ensureBookingsTable(sql);
    const rows = await sql`SELECT id, user_id, purpose, booking_id, status FROM payment_receipts WHERE id = ${cleanId} LIMIT 1`;
    if (rows.length === 0) {
      return res.status(404).json({ error: "not_found" });
    }
    const r = rows[0];
    await sql`
      UPDATE payment_receipts
      SET status = ${action}, admin_note = ${String(note).slice(0, 200)}, reviewed_at = NOW()
      WHERE id = ${cleanId}
    `;
    if (action === "approved") {
      if (r.purpose === "booking_fee" && r.booking_id) {
        await sql`UPDATE bookings SET status = 'paid' WHERE id = ${r.booking_id}`;
      } else if (r.purpose === "student_plan") {
        await sql`UPDATE users SET plan = 'paid' WHERE id = ${r.user_id}`;
      }
    }
  }

  return res.status(200).json({ ok: true, receiptId: cleanId, status: action });
}
