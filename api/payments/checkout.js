/**
 * Vercel Serverless Function: SATIM (CIB) & Algérie Poste (Edahabia) Checkout Init
 * Controlled by PAYMENT_PHASE=1 (booking fee only; lesson price paid directly to teacher).
 * Enforces idempotencyKey on payment records; booking stays pending_payment until signed webhook.
 */
import crypto from "crypto";
import { getSql, ensureBookingsTable } from "../_db.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const paymentPhase = Number(process.env.PAYMENT_PHASE || "1");
    const { bookingId, method = "edahabia", idempotencyKey } = req.body || {};
    if (!bookingId || !["edahabia", "cib"].includes(method)) {
      return res.status(400).json({ error: "Invalid bookingId or payment method" });
    }

    // Phase 1 collects ONLY the fixed platform booking fee (200 DZD)
    const amountDzd = 200;
    const idemKey = String(idempotencyKey || `idem_${bookingId}_${method}`).slice(0, 120);
    const sql = getSql();

    if (sql) {
      await ensureBookingsTable(sql);
      const existing = await sql`SELECT order_id, status FROM payments WHERE idempotency_key = ${idemKey} LIMIT 1`;
      if (existing.length > 0) {
        return res.status(200).json({
          paymentPhase,
          orderId: existing[0].order_id,
          method,
          amountDzd,
          status: existing[0].status,
          idempotent: true
        });
      }
    }

    const orderId = `MDR_${bookingId}_${crypto.randomBytes(4).toString("hex")}`;
    if (sql) {
      await sql`
        INSERT INTO payments (order_id, idempotency_key, booking_id, amount_dzd, method, status, payment_phase)
        VALUES (${orderId}, ${idemKey}, ${bookingId}, ${amountDzd}, ${method}, 'pending', ${paymentPhase})
      `;
    }

    const mode = process.env.PAYMENT_MODE || "sandbox";
    const secret = method === "cib" ? process.env.CIB_SECRET_KEY : process.env.EDAHABIA_API_KEY;
    if (mode === "live" && !secret) {
      return res.status(503).json({ error: "gateway_not_configured" });
    }

    const signature = secret
      ? crypto.createHmac("sha256", secret).update(`${orderId}|${amountDzd}|DZD`).digest("hex")
      : null;

    return res.status(200).json({
      paymentPhase,
      mode,
      orderId,
      method,
      amountDzd,
      signature,
      status: "pending_gateway_redirect"
    });
  } catch (err) {
    return res.status(500).json({ error: "Internal server error" });
  }
}
