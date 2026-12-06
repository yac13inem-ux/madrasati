/**
 * Vercel Serverless Function: SATIM (CIB) & Algérie Poste (Edahabia) Checkout Init
 * Phase 1 (Section 14): Collects fixed platform booking fee (200 DZD) or subscription fee.
 * Requires environment variables in Vercel:
 *   PAYMENT_MODE=sandbox | live
 *   CIB_MERCHANT_ID, CIB_SECRET_KEY, EDAHABIA_API_KEY
 */
import crypto from "crypto";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { bookingId, method = "edahabia", amountDzd = 200, returnUrl } = req.body || {};
    if (!bookingId || !["edahabia", "cib"].includes(method)) {
      return res.status(400).json({ error: "Invalid bookingId or payment method" });
    }

    const mode = process.env.PAYMENT_MODE || "sandbox";
    const orderId = `MDR_${bookingId}_${Date.now()}`;

    if (mode === "live") {
      const secret = method === "cib" ? process.env.CIB_SECRET_KEY : process.env.EDAHABIA_API_KEY;
      if (!secret) {
        return res.status(503).json({
          error: "gateway_not_configured",
          message: "Please configure CIB_SECRET_KEY / EDAHABIA_API_KEY in Vercel Environment Variables."
        });
      }
      // Signature ready for SATIM / Algérie Poste API registration
      const signature = crypto
        .createHmac("sha256", secret)
        .update(`${orderId}|${amountDzd}|DZD`)
        .digest("hex");

      return res.status(200).json({
        mode: "live",
        orderId,
        method,
        amountDzd,
        signature,
        status: "pending_gateway_redirect"
      });
    }

    // Sandbox response for testing before merchant keys are issued
    return res.status(200).json({
      mode: "sandbox",
      orderId,
      method,
      amountDzd,
      returnUrl: returnUrl || "https://madrasati-xvcy.vercel.app/#/dashboard",
      status: "paid_sandbox"
    });
  } catch (err) {
    return res.status(500).json({ error: "Internal server error" });
  }
}
