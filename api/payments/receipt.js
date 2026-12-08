/**
 * Vercel Serverless Function: Submit BaridiMob / CCP Payment Receipt
 * Checks duplicate txNumber and duplicate receiptHash (SHA-256) to prevent fraud.
 * Sets status = 'pending_review' for Admin approval within 24 hours.
 */
import crypto from "crypto";
import { readSessionFromReq, verifyCsrf } from "../_auth.js";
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

  const {
    purpose = "booking_fee",
    bookingId = "",
    amountDzd = 200,
    txNumber = "",
    receiptHash = "",
    receiptImage = ""
  } = req.body || {};

  const cleanTx = String(txNumber).trim().slice(0, 48);
  const cleanHash = String(receiptHash).trim().slice(0, 80);
  const cleanPurpose = ["booking_fee", "student_plan", "teacher_invoice"].includes(purpose) ? purpose : "booking_fee";
  const amount = Math.max(100, Math.min(50000, Number(amountDzd) || 200));

  if (!cleanTx || cleanTx.length < 4 || !cleanHash) {
    return res.status(400).json({ error: "missing_tx_or_receipt" });
  }
  if (receiptImage && !/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(receiptImage)) {
    return res.status(400).json({ error: "invalid_photo" });
  }

  const rid = "rcpt_" + crypto.randomBytes(5).toString("hex");
  const sql = getSql();
  if (sql) {
    await ensureBookingsTable(sql);
    const dup = await sql`
      SELECT id FROM payment_receipts
      WHERE tx_number = ${cleanTx} OR receipt_hash = ${cleanHash}
      LIMIT 1
    `;
    if (dup.length > 0) {
      return res.status(409).json({ error: "duplicate_receipt" });
    }

    await sql`
      INSERT INTO payment_receipts (id, user_id, user_name, purpose, booking_id, amount_dzd, tx_number, receipt_hash, receipt_image, status)
      VALUES (${rid}, ${session.user.id}, ${session.user.name}, ${cleanPurpose}, ${String(bookingId)}, ${amount}, ${cleanTx}, ${cleanHash}, ${String(receiptImage).slice(0, 280000)}, 'pending_review')
    `;
  }

  return res.status(201).json({ ok: true, receiptId: rid, status: "pending_review" });
}
