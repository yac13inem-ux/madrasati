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
      status TEXT NOT NULL DEFAULT 'pending_payment',
      price_dzd INTEGER NOT NULL DEFAULT 0,
      booking_fee_dzd INTEGER NOT NULL DEFAULT 200,
      meet_link TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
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
