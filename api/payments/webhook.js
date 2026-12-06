/**
 * Vercel Serverless Function: Signed Payment Gateway Webhook
 * Booking is confirmed ONLY after a valid HMAC-SHA256 signed gateway webhook,
 * never by client redirect. Enforces idempotency via gatewayEventId & payment status.
 */
import crypto from "crypto";
import { getSql, ensureBookingsTable } from "../_db.js";

export function verifyWebhookSignature(rawBody, signature, secret) {
  if (!secret || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const sigBuf = Buffer.from(String(signature));
  const expBuf = Buffer.from(expected);
  return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const secret = process.env.PAYMENT_WEBHOOK_SECRET || "";
  const signature = req.headers["x-gateway-signature"] || "";
  const rawBody = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});

  if (!verifyWebhookSignature(rawBody, signature, secret)) {
    return res.status(401).json({ error: "Invalid webhook signature" });
  }

  const { orderId, status, gatewayEventId } = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
  if (!orderId || !status || !gatewayEventId) {
    return res.status(400).json({ error: "Missing orderId, status, or gatewayEventId" });
  }

  const sql = getSql();
  if (sql) {
    await ensureBookingsTable(sql);
    // Idempotency check: if this gatewayEventId or paid order was already processed, return 200 safely
    const dupEvent = await sql`SELECT order_id, status FROM payments WHERE gateway_event_id = ${String(gatewayEventId)} LIMIT 1`;
    if (dupEvent.length > 0) {
      return res.status(200).json({ received: true, idempotent: true, orderId: dupEvent[0].order_id, status: dupEvent[0].status });
    }

    const rows = await sql`SELECT booking_id, status FROM payments WHERE order_id = ${String(orderId)} LIMIT 1`;
    if (rows.length === 0) {
      return res.status(404).json({ error: "order_not_found" });
    }
    if (rows[0].status === "paid") {
      return res.status(200).json({ received: true, idempotent: true, orderId, status: "paid" });
    }

    if (status === "paid") {
      await sql`
        UPDATE payments SET status = 'paid', gateway_event_id = ${String(gatewayEventId)}, confirmed_at = NOW()
        WHERE order_id = ${String(orderId)}
      `;
      await sql`UPDATE bookings SET status = 'paid' WHERE id = ${rows[0].booking_id}`;
    } else if (status === "failed" || status === "cancelled") {
      await sql`UPDATE payments SET status = ${String(status)}, gateway_event_id = ${String(gatewayEventId)} WHERE order_id = ${String(orderId)}`;
      await sql`UPDATE bookings SET status = 'cancelled' WHERE id = ${rows[0].booking_id}`;
    }
  }

  return res.status(200).json({ received: true, idempotent: false, orderId, status });
}
