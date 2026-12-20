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
      status TEXT NOT NULL DEFAULT 'requested',
      price_dzd INTEGER NOT NULL DEFAULT 0,
      booking_fee_dzd INTEGER NOT NULL DEFAULT 0,
      meet_link TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
  // Users must exist before the additive ALTERs below touch it; on a fresh
  // database altering a missing table made every bootstrap call fail.
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      whatsapp TEXT DEFAULT '',
      photo_url TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
  // Additive columns/tables for guardian consent, reviews, complaints,
  // commissions and dated slots. Existing deployments migrate in place.
  for (const stmt of [
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS student_user_id TEXT DEFAULT ''`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS session_type TEXT DEFAULT 'full'`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS slot_date DATE`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS guardian_name TEXT DEFAULT ''`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS guardian_consent BOOLEAN DEFAULT FALSE`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS commission_dzd INTEGER DEFAULT 0`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS review_rating INTEGER`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS review_comment TEXT DEFAULT ''`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS complaint_reason TEXT DEFAULT ''`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS complaint_status TEXT DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_name TEXT DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_whatsapp TEXT DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_consent_at TIMESTAMP`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT 'free'`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS class_mode TEXT DEFAULT 'individual'`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS group_max INTEGER DEFAULT 1`,
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS commission_status TEXT DEFAULT 'free'`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS teacher_profile_id TEXT DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS price_individual INTEGER DEFAULT 1200`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS price_group INTEGER DEFAULT 700`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS group_enabled BOOLEAN DEFAULT TRUE`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS group_max INTEGER DEFAULT 8`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS teacher_subjects TEXT DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS teacher_levels TEXT DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS teacher_wilaya_code INTEGER DEFAULT 16`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS teacher_diploma TEXT DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_url TEXT DEFAULT ''`
  ]) await sql.query(stmt);
  // Individual lessons are exclusive; group classes share a slot up to the
  // teacher's cap (enforced atomically at insert time in api/bookings.js).
  await sql.query(`DROP INDEX IF EXISTS bookings_teacher_slot_date_active`);
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS bookings_individual_slot_date_active
    ON bookings (teacher_id, slot_id, slot_date) WHERE status != 'cancelled' AND slot_date IS NOT NULL AND COALESCE(class_mode,'individual')='individual'`;
  await sql`
    CREATE TABLE IF NOT EXISTS booking_messages (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      sender_user_id TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )`;
  await sql`CREATE INDEX IF NOT EXISTS booking_messages_booking_idx ON booking_messages (booking_id, created_at)`;
  await sql`
    CREATE TABLE IF NOT EXISTS payments (
      order_id TEXT PRIMARY KEY,
      idempotency_key TEXT UNIQUE NOT NULL,
      booking_id TEXT NOT NULL,
      amount_dzd INTEGER NOT NULL,
      method TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      gateway_event_id TEXT UNIQUE,
      payment_phase INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT NOW(),
      confirmed_at TIMESTAMP
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS teacher_documents (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL,
      doc_type TEXT NOT NULL CHECK(doc_type IN ('national_id', 'diploma')),
      mime_type TEXT NOT NULL,
      byte_size INTEGER NOT NULL,
      sha256_hash TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      whatsapp TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS verification_audit_log (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL,
      admin_email TEXT NOT NULL,
      action TEXT NOT NULL CHECK(action IN ('approved', 'rejected', 'revoked')),
      reason TEXT NOT NULL,
      decided_at TIMESTAMP DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS ad_banners (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT DEFAULT '',
      link_url TEXT DEFAULT '', image_url TEXT DEFAULT '',
      pages TEXT NOT NULL DEFAULT 'all', price_dzd INTEGER NOT NULL DEFAULT 0,
      starts_at DATE, ends_at DATE, active BOOLEAN NOT NULL DEFAULT TRUE,
      minor_safe BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW()
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS teacher_requests (
      id TEXT PRIMARY KEY, contact_email TEXT NOT NULL,
      subject_id TEXT DEFAULT '', level_id TEXT DEFAULT '', wilaya_code INTEGER,
      note TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'new',
      created_at TIMESTAMP DEFAULT NOW()
    )`;
  await sql`CREATE INDEX IF NOT EXISTS teacher_requests_created_idx ON teacher_requests (created_at DESC)`;
  await sql`
    CREATE TABLE IF NOT EXISTS payment_receipts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      purpose TEXT NOT NULL,
      booking_id TEXT DEFAULT '',
      amount_dzd INTEGER NOT NULL,
      tx_number TEXT UNIQUE NOT NULL,
      receipt_hash TEXT UNIQUE NOT NULL,
      receipt_image TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending_review',
      admin_note TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW(),
      reviewed_at TIMESTAMP
    )
  `;
}
