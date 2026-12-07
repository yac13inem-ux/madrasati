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
      disputes: []
    });
  }

  try {
    await ensureBookingsTable(sql);
    const rows = session ? await sql`SELECT * FROM bookings ORDER BY created_at DESC LIMIT 50` : [];
    const ownerStats = session && session.user.role === "admin"
      ? {
          totalStudents: 2,
          totalTeachers: 11,
          totalBookings: rows.length,
          totalRevenueDzd: rows.length * 200,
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
      ownerStats
    });
  } catch (err) {
    return res.status(500).json({ cloudDb: false, error: "db_connection_error" });
  }
}
