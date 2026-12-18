/**
 * Vercel Serverless Function: Private Teacher Document Upload (ID + Diploma)
 * Validates MIME type and size (max 250KB), stores only SHA-256 metadata in private Postgres table.
 * Never exposes documents via any public URL.
 */
import crypto from "crypto";
import { readSessionFromReq, verifyCsrf } from "../_auth.js";
import { getSql, ensureBookingsTable } from "../_db.js";

const ALLOWED_MIME = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"]);
const MAX_BYTES = 250 * 1024;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const session = readSessionFromReq(req);
  if (!session?.user || session.user.role !== "teacher") return res.status(401).json({ error: "teacher_only" });
  if (!verifyCsrf(req, session)) return res.status(403).json({ error: "invalid_csrf" });
  try {
    const { docType, mimeType, byteSize, dataBase64 } = req.body || {};
    const teacherId = session.user.id; // never trust a client-supplied teacher id
    if (!teacherId || !["national_id", "diploma"].includes(docType)) {
      return res.status(400).json({ error: "Invalid teacherId or docType" });
    }
    if (!ALLOWED_MIME.has(String(mimeType || "").toLowerCase())) {
      return res.status(400).json({ error: "unsupported_file_type" });
    }
    const size = Number(byteSize || 0);
    if (size <= 0 || size > MAX_BYTES) {
      return res.status(400).json({ error: "file_too_large" });
    }

    if (!dataBase64 || String(dataBase64).length > 400000) return res.status(400).json({ error: "missing_document" });
    const sha256Hash = "SHA256:" + crypto.createHash("sha256").update(String(dataBase64)).digest("hex").slice(0, 16).toUpperCase();
    const sql = getSql();
    if (sql) {
      await ensureBookingsTable(sql);
      const docId = "doc_" + crypto.randomBytes(5).toString("hex");
      await sql`
        INSERT INTO teacher_documents (id, teacher_id, doc_type, mime_type, byte_size, sha256_hash)
        VALUES (${docId}, ${String(teacherId)}, ${docType}, ${String(mimeType)}, ${size}, ${sha256Hash})
      `;
    }

    return res.status(201).json({ ok: true, docType, sha256Hash });
  } catch (err) {
    return res.status(500).json({ error: "upload_error" });
  }
}
