/**
 * Vercel Serverless Function: Cloud Postgres Bootstrap & Health Check
 * Connects to Neon Postgres via process.env.DATABASE_URL or POSTGRES_URL.
 */
import { getSql, ensureBookingsTable } from "./_db.js";

export default async function handler(req, res) {
  const sql = getSql();
  if (!sql) {
    return res.status(200).json({
      cloudDb: false,
      user: null,
      customTeachers: [],
      bookings: [],
      disputes: []
    });
  }

  try {
    await ensureBookingsTable(sql);
    const rows = await sql`SELECT * FROM bookings ORDER BY created_at DESC LIMIT 50`;
    return res.status(200).json({
      cloudDb: true,
      user: null,
      customTeachers: [],
      bookings: rows,
      disputes: []
    });
  } catch (err) {
    return res.status(500).json({ cloudDb: false, error: "db_connection_error" });
  }
}
