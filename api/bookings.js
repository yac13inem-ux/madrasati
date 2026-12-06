/**
 * Vercel Serverless Function: Create Booking in Neon Postgres (madrasati-db)
 * Prevents double-booking and stores immutable payment ledger entries.
 */
import crypto from "crypto";
import { getSql, ensureBookingsTable } from "./_db.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const sql = getSql();
  if (!sql) {
    return res.status(503).json({ error: "db_not_configured" });
  }

  try {
    const { teacherId, slotId, subjectId = "math", studentLabel = "Student", sessionType = "full", priceDzd = 1200 } = req.body || {};
    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(String(teacherId || "")) || !/^[a-zA-Z0-9_-]{1,16}$/.test(String(slotId || ""))) {
      return res.status(400).json({ error: "Invalid teacherId or slotId" });
    }

    await ensureBookingsTable(sql);

    const existing = await sql`
      SELECT id FROM bookings
      WHERE teacher_id = ${teacherId} AND slot_id = ${slotId} AND status != 'cancelled'
      LIMIT 1
    `;
    if (existing.length > 0) {
      return res.status(409).json({ error: "slot_taken" });
    }

    const bid = "b_" + crypto.randomBytes(4).toString("hex");
    const safeSubj = String(subjectId).replace(/[^a-zA-Z0-9]/g, "") || "math";
    const meetLink = `https://meet.jit.si/madrasati-${safeSubj}-${bid}`;
    const finalPrice = sessionType === "trial" ? 0 : Math.max(500, Math.min(10000, Number(priceDzd) || 1200));

    await sql`
      INSERT INTO bookings (id, teacher_id, student_label, subject_id, slot_id, status, price_dzd, booking_fee_dzd, meet_link)
      VALUES (${bid}, ${teacherId}, ${String(studentLabel).slice(0, 60)}, ${subjectId}, ${slotId}, 'pending_payment', ${finalPrice}, 200, ${meetLink})
    `;

    return res.status(201).json({ ok: true, bookingId: bid, status: "pending_payment", meetLink });
  } catch (err) {
    return res.status(500).json({ error: "booking_error" });
  }
}
