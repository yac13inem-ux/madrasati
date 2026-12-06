/**
 * Shared Neon Postgres helper for Vercel Serverless Functions (Zero DDL Duplication)
 */
import { neon } from "@neondatabase/serverless";

export function getSql() {
  const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  return dbUrl ? neon(dbUrl) : null;
}

export async function ensureBookingsTable(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL,
      student_label TEXT NOT NULL,
      subject_id TEXT NOT NULL,
      slot_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'paid',
      price_dzd INTEGER NOT NULL DEFAULT 0,
      booking_fee_dzd INTEGER NOT NULL DEFAULT 200,
      meet_link TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
}
