/**
 * Vercel Serverless Function: Cloud Postgres Bootstrap & Signed Session Reader
 */
import { readSessionFromReq, verifyCsrf } from "./_auth.js";
import { getSql, ensureBookingsTable } from "./_db.js";

export default async function handler(req, res) {
  const session = readSessionFromReq(req);
  const sql = getSql();
  if (req.method === "POST") { // profile update multiplexed here (12-function limit)
    if (!session?.user) return res.status(401).json({ error: "unauthorized" });
    if (!verifyCsrf(req, session)) return res.status(403).json({ error: "invalid_csrf" });
    if (!sql) return res.status(503).json({ error: "db_not_configured" });
    await ensureBookingsTable(sql);
    await sql`UPDATE users SET whatsapp=${String(req.body?.whatsapp || "").slice(0,24)} WHERE id=${session.user.id}`;
    return res.status(200).json({ ok: true });
  }

  if (!sql) {
    return res.status(200).json({
      cloudDb: false,
      user: session ? session.user : null,
      csrfToken: session ? session.csrfToken : null,
      customTeachers: [],
      bookings: [],
      disputes: [],
      reviews: [],
      receipts: [],
      verificationOverrides: {}
    });
  }

  try {
    await ensureBookingsTable(sql);
    const isAdmin = session?.user?.role === "admin" && session.user.id === "u_admin";
    // Bookings have no verified owner column yet, so do not expose other
    // users' bookings to ordinary accounts. Admin receives only fields
    // needed for operations (no meet links or contact details).
    const cols = `id, teacher_id, student_label, subject_id, slot_id, slot_date, session_type, status, price_dzd, booking_fee_dzd, commission_dzd, review_rating, complaint_reason, complaint_status, created_at`;
    const rows = isAdmin
      ? await sql.query(`SELECT ${cols} FROM bookings ORDER BY created_at DESC LIMIT 100`)
      : session?.user
        ? await sql.query(`SELECT ${cols}, meet_link FROM bookings WHERE student_user_id=$1 ORDER BY created_at DESC LIMIT 50`, [session.user.id])
        : [];
    const reviews = await sql`SELECT id, teacher_id, 'Student' AS student_label, review_rating, review_comment, reviewed_at FROM bookings WHERE reviewed_at IS NOT NULL ORDER BY reviewed_at DESC LIMIT 50`;
    const disputes = isAdmin
      ? await sql`SELECT id AS booking_id, teacher_id, student_label, complaint_reason AS reason, complaint_status AS status FROM bookings WHERE complaint_status='open' ORDER BY created_at DESC LIMIT 50`
      : [];

    // Latest teacher verification status overrides from audit log
    const verLogs = await sql`
      SELECT teacher_id, action, decided_at
      FROM verification_audit_log
      ORDER BY decided_at DESC
    `;
    const verificationOverrides = {};
    for (const log of verLogs) {
      if (!verificationOverrides[log.teacher_id]) {
        verificationOverrides[log.teacher_id] =
          log.action === "approved" ? "verified" : log.action === "rejected" ? "rejected" : "unverified";
      }
    }

    let receipts = [];
    if (isAdmin) {
      receipts = await sql`SELECT id, user_name, purpose, booking_id, amount_dzd, tx_number, receipt_image, status, created_at FROM payment_receipts ORDER BY created_at DESC LIMIT 100`;
    } else if (session?.user) {
      receipts = await sql`SELECT id, purpose, amount_dzd, tx_number, status, created_at FROM payment_receipts WHERE user_id = ${session.user.id} ORDER BY created_at DESC LIMIT 20`;
    }

    let ownerStats = null;
    if (isAdmin) {
      const [counts] = await sql`
        SELECT
          (SELECT COUNT(*)::int FROM users WHERE role = 'student') AS students,
          (SELECT COUNT(*)::int FROM users WHERE role = 'teacher') AS teachers,
          (SELECT COUNT(*)::int FROM bookings) AS bookings,
          (SELECT COALESCE(SUM(amount_dzd), 0)::int FROM payment_receipts WHERE status = 'approved') AS revenue,
          (SELECT COALESCE(SUM(commission_dzd), 0)::int FROM bookings WHERE status IN ('paid','completed')) AS commissions_due,
          (SELECT COUNT(*)::int FROM bookings WHERE complaint_status='open') AS open_complaints
      `;
      ownerStats = {
        totalStudents: counts?.students || 0,
        totalTeachers: counts?.teachers || 0,
        totalBookings: counts?.bookings || 0,
        totalRevenueDzd: counts?.revenue || 0,
        commissionsDueDzd: counts?.commissions_due || 0,
        openComplaints: counts?.open_complaints || 0,
        // Privacy: no user directory, emails, phone numbers or password data.
        recentUsers: []
      };
    }

    return res.status(200).json({
      cloudDb: true,
      user: session ? session.user : null,
      csrfToken: session ? session.csrfToken : null,
      customTeachers: [],
      bookings: rows,
      disputes,
      reviews,
      receipts,
      verificationOverrides,
      ownerStats
    });
  } catch (err) {
    return res.status(500).json({ cloudDb: false, error: "db_connection_error" });
  }
}
