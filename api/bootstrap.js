/**
 * Vercel Serverless Function: Cloud Postgres Bootstrap & Signed Session Reader
 */
import { readSessionFromReq } from "./_auth.js";
import { getSql, ensureBookingsTable } from "./_db.js";

export default async function handler(req, res) {
  const session = readSessionFromReq(req);
  const sql = getSql();

  if (!sql) {
    return res.status(200).json({
      cloudDb: false,
      user: session ? session.user : null,
      csrfToken: session ? session.csrfToken : null,
      customTeachers: [],
      bookings: [],
      disputes: [],
      receipts: [],
      verificationOverrides: {}
    });
  }

  try {
    await ensureBookingsTable(sql);
    const rows = session ? await sql`SELECT * FROM bookings ORDER BY created_at DESC LIMIT 50` : [];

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
    if (session?.user?.role === "admin") {
      receipts = await sql`SELECT * FROM payment_receipts ORDER BY created_at DESC LIMIT 50`;
    } else if (session?.user) {
      receipts = await sql`SELECT id, purpose, amount_dzd, tx_number, status, created_at FROM payment_receipts WHERE user_id = ${session.user.id} ORDER BY created_at DESC LIMIT 20`;
    }

    const ownerStats = session && session.user.role === "admin"
      ? {
          totalStudents: 2,
          totalTeachers: 11,
          totalBookings: rows.length,
          totalRevenueDzd: receipts.filter((r) => r.status === "approved").reduce((sum, r) => sum + (Number(r.amount_dzd) || 0), 0),
          recentUsers: [
            { id: "u_admin", name: session.user.name, maskedEmail: "ad***@gmail.com", role: "admin", createdAt: "2026-12-06" }
          ]
        }
      : null;

    return res.status(200).json({
      cloudDb: true,
      user: session ? session.user : null,
      csrfToken: session ? session.csrfToken : null,
      customTeachers: [],
      bookings: rows,
      disputes: [],
      receipts,
      verificationOverrides,
      ownerStats
    });
  } catch (err) {
    return res.status(500).json({ cloudDb: false, error: "db_connection_error" });
  }
}
