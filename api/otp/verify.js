// يقارن الرمز المُدخل بالرمز المتوقع للنافذة الحالية أو السابقة (صلاحية من 5 إلى 10 دقائق).
const crypto = require("crypto");
const { valid, norm, current, codeFor } = require("../_otp");
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "bad" });
  const email = norm(req.body && req.body.email), code = String((req.body && req.body.code) || "");
  if (!valid(email) || !/^\d{6}$/.test(code) || !process.env.OTP_SECRET) return res.status(400).json({ error: "bad" });
  const w = current();
  const ok = [w, w - 1].some((x) => crypto.timingSafeEqual(Buffer.from(codeFor(email, x)), Buffer.from(code)));
  return ok ? res.status(200).json({ ok: true }) : res.status(400).json({ error: "bad" });
};
