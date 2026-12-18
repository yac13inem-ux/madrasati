/**
 * Vercel Serverless Function: Stateless Signed Gmail OTP Generator
 * Sends real email via Resend API when RESEND_API_KEY is configured;
 * otherwise returns a clear error in production (never fakes sending).
 */
import crypto from "crypto";
import { signToken } from "../_auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@gmail\.com$/.test(email)) {
    return res.status(400).json({ error: "invalid_gmail" });
  }

  const otp = String(crypto.randomInt(100000, 999999));
  const resendKey = process.env.RESEND_API_KEY || "";

  if (resendKey) {
    const mailRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || "Madrasati <onboarding@resend.dev>",
        to: [email],
        subject: "رمز التحقق — منصة مدرستي (Madrasati)",
        text: `رمز التحقق الخاص بك هو: ${otp} (صالح لمدة 5 دقائق).`
      })
    });
    if (!mailRes.ok) {
      return res.status(502).json({ error: "email_send_failed" });
    }
  } else if (process.env.VERCEL_ENV === "production" && process.env.ALLOW_DEMO_OTP !== "1") {
    return res.status(503).json({ error: "email_sender_not_configured" });
  }

  const otpToken = signToken({ email, otp, exp: Date.now() + 300_000 });
  if (!otpToken) return res.status(503).json({ error: "auth_not_configured" });
  res.setHeader(
    "Set-Cookie",
    `madrasati_otp=${otpToken}; HttpOnly; SameSite=Strict; Secure; Path=/; Max-Age=300`
  );

  const payload = { ok: true };
  if (process.env.VERCEL_ENV !== "production" || process.env.ALLOW_DEMO_OTP === "1") {
    payload.demoOtp = otp;
  }
  return res.status(200).json(payload);
}
