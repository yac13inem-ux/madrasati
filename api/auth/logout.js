/**
 * Vercel Serverless Function: Logout (clears HttpOnly session cookie)
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  res.setHeader("Set-Cookie", "madrasati_session=; HttpOnly; SameSite=Strict; Secure; Path=/; Max-Age=0");
  return res.status(200).json({ ok: true });
}
