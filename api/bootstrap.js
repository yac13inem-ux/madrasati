/**
 * Vercel Serverless Function: Cloud Postgres Bootstrap & Signed Session Reader
 */
import crypto from "crypto";
import { getSql, ensureBookingsTable } from "./_db.js";

function readSignedSession(cookieHeader, secret) {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)madrasati_session=([^;]+)/);
  if (!match) return null;
  const [data, sig] = match[1].split(".");
  if (!data || !sig) return null;
  const expected = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  const secret = process.env.SESSION_SECRET || process.env.DATABASE_URL || "madrasati_vercel_session_key_2026";
  const session = readSignedSession(req.headers.cookie || "", secret);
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
