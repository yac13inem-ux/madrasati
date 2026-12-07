/**
 * Vercel Serverless Function: Stateless Signed Gmail OTP Generator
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
  const otpToken = signToken({ email, otp, exp: Date.now() + 300_000 });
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
