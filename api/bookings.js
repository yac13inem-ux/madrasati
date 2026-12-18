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
    if (action === "message" || action === "review" || action === "complaint" || action === "cancel" || action === "complete" || action === "accept" || action === "reject") {
      const bookingId = String(body.bookingId || "").slice(0, 40);
      const rows = await sql`SELECT * FROM bookings WHERE id=${bookingId} LIMIT 1`;
      if (!rows.length) return res.status(404).json({ error: "not_found" });
      const b = rows[0];
      const isOwner = b.student_user_id === session.user.id;
      const isAdmin = session.user.role === "admin" && session.user.id === "u_admin";
      const isTeacherOwner = session.user.role === "teacher" && (b.teacher_id === session.user.id || b.teacher_id === session.user.teacherId);
      if (action === "message") {
        // Internal messaging opens only after the teacher confirms (paid/completed).
        if (!isOwner && !isTeacherOwner) return res.status(403).json({ error: "forbidden" });
        if (!["paid", "completed"].includes(b.status)) return res.status(403).json({ error: "messaging_locked_until_confirmed" });
        const text = String(body.text || "").trim().slice(0, 1000);
        if (!text) return res.status(400).json({ error: "empty_message" });
        const prior = await sql`SELECT COUNT(*)::int AS n FROM booking_messages WHERE booking_id=${bookingId}`;
        // Block phone/WhatsApp numbers in the first messages to prevent off-platform deals.
        const digits = text.replace(/\D/g, "");
        if ((prior[0]?.n || 0) < 5 && (digits.length >= 9 || /wa\.me|whatsapp|واتساب/i.test(text)))
          return res.status(400).json({ error: "phone_not_allowed_yet" });
        const mid = "m_" + crypto.randomBytes(5).toString("hex");
        await sql`INSERT INTO booking_messages (id, booking_id, sender_user_id, sender_role, body) VALUES (${mid}, ${bookingId}, ${session.user.id}, ${session.user.role}, ${text})`;
        return res.status(201).json({ ok: true, messageId: mid });
      }
      if (action === "message" || action === "review") {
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
        if (!isTeacherOwner && !isAdmin) return res.status(403).json({ error: "forbidden" });
        if (action === "accept")
          await sql`UPDATE bookings SET status='paid', commission_status=CASE WHEN commission_dzd>0 THEN 'due' ELSE 'free' END WHERE id=${bookingId} AND status='requested'`;
        else
          await sql`UPDATE bookings SET status='cancelled', commission_status='free' WHERE id=${bookingId} AND status='requested'`;
        return res.status(200).json({ ok: true });
      }
      // complete: only a confirmed lesson can be completed; commission stays due.
      if (!isTeacherOwner && !isAdmin) return res.status(403).json({ error: "forbidden" });
      await sql`UPDATE bookings SET status='completed', commission_status=CASE WHEN commission_dzd>0 THEN 'due' ELSE 'free' END WHERE id=${bookingId} AND status='paid'`;
      return res.status(200).json({ ok: true });
    }

    if (session.user.role !== "student") return res.status(403).json({ error: "student_only" });
    const { teacherId, slotId, subjectId = "math", studentLabel = "Student", sessionType = "full", priceDzd = 1200, groupPriceDzd = 0, classMode = "individual", groupMax = 8, slotDate = "", isMinor = false, guardianName = "", guardianWhatsapp = "", guardianConsent = false } = body;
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
    const mode = classMode === "group" ? "group" : "individual";
    // Teacher-set prices/cap from their account when available (server-side truth);
    // bounded client values only for catalogue teachers without an account yet.
    const [tset] = await sql`SELECT price_individual, price_group, group_enabled, group_max FROM users WHERE role='teacher' AND (id=${teacherId} OR teacher_profile_id=${teacherId}) LIMIT 1`;
    if (mode === "group" && tset && tset.group_enabled === false) return res.status(400).json({ error: "group_not_offered" });
    const cap = mode === "group" ? Math.max(2, Math.min(30, Number(tset?.group_max || groupMax) || 8)) : 1;
    const basePrice = mode === "group"
      ? Number(tset?.price_group || groupPriceDzd || Math.round((Number(priceDzd) || 1200) * 0.6))
      : Number(tset?.price_individual || priceDzd);
    const finalPrice = type === "trial" ? 0 : Math.max(200, Math.min(10000, basePrice || 1200));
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
        INSERT INTO bookings (id, teacher_id, student_user_id, student_label, subject_id, slot_id, slot_date, session_type, status, price_dzd, booking_fee_dzd, commission_dzd, commission_status, class_mode, group_max, guardian_name, guardian_consent, meet_link)
        SELECT ${bid}, ${teacherId}, ${session.user.id}, ${String(studentLabel).slice(0, 60)}, ${safeSubj}, ${slotId}, ${slotDate}, ${type}, 'requested', ${finalPrice}, 0, ${commission}, 'pending', ${mode}, ${cap}, ${isMinor ? String(guardianName).slice(0, 80) : ""}, ${Boolean(isMinor && guardianConsent)}, ${meetLink}
        WHERE (SELECT COUNT(*) FROM bookings WHERE teacher_id=${teacherId} AND slot_id=${slotId} AND slot_date=${slotDate} AND status != 'cancelled' AND COALESCE(class_mode,'individual')=${mode}) < ${cap}
          AND NOT EXISTS (SELECT 1 FROM bookings WHERE teacher_id=${teacherId} AND slot_id=${slotId} AND slot_date=${slotDate} AND status != 'cancelled' AND COALESCE(class_mode,'individual') != ${mode})
        RETURNING id`;
      if (!inserted.length) return res.status(409).json({ error: "slot_taken" });
    } catch (e) {
      if (String(e?.message || "").includes("bookings_individual_slot_date_active")) return res.status(409).json({ error: "slot_taken" });
      throw e;
    }
    return res.status(201).json({ ok: true, bookingId: bid, status: "requested", sessionType: type, classMode: mode, priceDzd: finalPrice, commissionDzd: commission });
  } catch (err) {
    return res.status(500).json({ error: "booking_error" });
  }
}
