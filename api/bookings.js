/**
 * Bookings + post-lesson review + complaint, multiplexed into one function
 * to stay within the Hobby plan's 12 Serverless Functions.
 */
import crypto from "crypto";
import { readSessionFromReq, verifyCsrf } from "./_auth.js";
import { getSql, ensureBookingsTable } from "./_db.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const session = readSessionFromReq(req);
  if (!session?.user) return res.status(401).json({ error: "unauthorized" });
  if (!verifyCsrf(req, session)) return res.status(403).json({ error: "invalid_csrf" });
  const sql = getSql();
  if (!sql) return res.status(503).json({ error: "db_not_configured" });
  const body = req.body || {};
  const action = String(body.action || "create");
  try {
    await ensureBookingsTable(sql);
    if (action === "review" || action === "complaint" || action === "cancel" || action === "complete" || action === "accept" || action === "reject") {
      const bookingId = String(body.bookingId || "").slice(0, 40);
      const rows = await sql`SELECT * FROM bookings WHERE id=${bookingId} LIMIT 1`;
      if (!rows.length) return res.status(404).json({ error: "not_found" });
      const b = rows[0];
      const isOwner = b.student_user_id === session.user.id;
      const isAdmin = session.user.role === "admin" && session.user.id === "u_admin";
      if (action === "review") {
        const rating = Number(body.rating);
        if (!isOwner || b.status !== "completed" || b.reviewed_at || !(rating >= 1 && rating <= 5))
          return res.status(400).json({ error: "review_not_allowed" });
        await sql`UPDATE bookings SET review_rating=${rating}, review_comment=${String(body.comment || "").slice(0, 500)}, reviewed_at=NOW() WHERE id=${bookingId}`;
        return res.status(200).json({ ok: true });
      }
      if (action === "complaint") {
        const reason = String(body.reason || "").trim().slice(0, 500);
        if (!isOwner || !reason || b.complaint_status === "open") return res.status(400).json({ error: "complaint_not_allowed" });
        await sql`UPDATE bookings SET complaint_reason=${reason}, complaint_status='open' WHERE id=${bookingId}`;
        return res.status(200).json({ ok: true });
      }
      if (action === "cancel") {
        if (!isOwner && !isAdmin) return res.status(403).json({ error: "forbidden" });
        await sql`UPDATE bookings SET status='cancelled' WHERE id=${bookingId} AND status != 'completed'`;
        return res.status(200).json({ ok: true });
      }
      if (action === "accept" || action === "reject") {
        if (session.user.role !== "teacher" && !isAdmin) return res.status(403).json({ error: "forbidden" });
        await sql`UPDATE bookings SET status=${action === "accept" ? "paid" : "cancelled"} WHERE id=${bookingId} AND status='requested'`;
        return res.status(200).json({ ok: true });
      }
      // complete: teacher/admin marks a confirmed lesson done, unlocking review
      if (session.user.role !== "teacher" && !isAdmin) return res.status(403).json({ error: "forbidden" });
      await sql`UPDATE bookings SET status='completed' WHERE id=${bookingId} AND status IN ('paid','requested')`;
      return res.status(200).json({ ok: true });
    }

    if (session.user.role !== "student") return res.status(403).json({ error: "student_only" });
    const { teacherId, slotId, subjectId = "math", studentLabel = "Student", sessionType = "full", priceDzd = 1200, slotDate = "", isMinor = false, guardianName = "", guardianWhatsapp = "", guardianConsent = false } = body;
    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(String(teacherId || "")) || !/^[a-zA-Z0-9_-]{1,32}$/.test(String(slotId || "")))
      return res.status(400).json({ error: "Invalid teacherId or slotId" });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(slotDate)) || new Date(slotDate + "T23:59:59") < new Date())
      return res.status(400).json({ error: "invalid_slot_date" });
    if (isMinor && (!guardianConsent || !String(guardianName).trim() || String(guardianWhatsapp).replace(/\D/g, "").length < 9))
      return res.status(400).json({ error: "guardian_consent_required" });
    const type = sessionType === "trial" ? "trial" : "full";
    if (type === "trial") {
      const prior = await sql`SELECT id FROM bookings WHERE student_user_id=${session.user.id} AND teacher_id=${teacherId} AND session_type='trial' AND status != 'cancelled' LIMIT 1`;
      if (prior.length) return res.status(409).json({ error: "trial_already_used" });
    }
    const finalPrice = type === "trial" ? 0 : Math.max(500, Math.min(10000, Number(priceDzd) || 1200));
    // 10% commission only after the teacher's first month of bookings; no students => no commission.
    const [first] = await sql`SELECT MIN(created_at) AS first_at FROM bookings WHERE teacher_id=${teacherId} AND status != 'cancelled'`;
    const afterFreeMonth = first?.first_at && (Date.now() - new Date(first.first_at).getTime()) > 30 * 86400 * 1000;
    const commission = type === "full" && afterFreeMonth ? Math.round(finalPrice * 0.10) : 0;
    const bid = "b_" + crypto.randomBytes(4).toString("hex");
    const safeSubj = String(subjectId).replace(/[^a-zA-Z0-9]/g, "") || "math";
    const meetLink = `https://meet.jit.si/madrasati-${safeSubj}-${bid}`;
    try {
      // Atomic insert guarded by the unique partial index: no double-booking race.
      const inserted = await sql`
        INSERT INTO bookings (id, teacher_id, student_user_id, student_label, subject_id, slot_id, slot_date, session_type, status, price_dzd, booking_fee_dzd, commission_dzd, guardian_name, guardian_consent, meet_link)
        SELECT ${bid}, ${teacherId}, ${session.user.id}, ${String(studentLabel).slice(0, 60)}, ${safeSubj}, ${slotId}, ${slotDate}, ${type}, 'requested', ${finalPrice}, 0, ${commission}, ${isMinor ? String(guardianName).slice(0, 80) : ""}, ${Boolean(isMinor && guardianConsent)}, ${meetLink}
        WHERE NOT EXISTS (SELECT 1 FROM bookings WHERE teacher_id=${teacherId} AND slot_id=${slotId} AND slot_date=${slotDate} AND status != 'cancelled')
        RETURNING id`;
      if (!inserted.length) return res.status(409).json({ error: "slot_taken" });
    } catch (e) {
      if (String(e?.message || "").includes("bookings_teacher_slot_date_active")) return res.status(409).json({ error: "slot_taken" });
      throw e;
    }
    return res.status(201).json({ ok: true, bookingId: bid, status: "requested", sessionType: type, commissionDzd: commission });
  } catch (err) {
    return res.status(500).json({ error: "booking_error" });
  }
}
