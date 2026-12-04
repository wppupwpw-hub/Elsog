// ينشئ حساب التاجر أو الزبون في Supabase بعد التحقق من رمز Brevo. المفتاح السري يبقى في متغيرات Vercel فقط.
const { valid, norm } = require("./_otp");
const checkCode = require("./_check");
const env = require("./_sb");
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "bad" });
  const b = req.body || {};
  const email = norm(b.email), code = String(b.code || ""), password = String(b.password || "");
  const role = b.role === "customer" ? "customer" : "merchant";
  const name = String(b.name || "").trim(), wil = String(b.wil || "").trim();
  const com = role === "customer" ? "" : String(b.com || "").trim().slice(0, 60), phone = String(b.phone || "").trim();
  if (!valid(email) || password.length < 8 || password.length > 72 || name.length < 2 || name.length > 80 || (role === "merchant" && (!wil || wil.length > 40)))
    return res.status(400).json({ error: "bad" });
  if (phone && !/^0[5-7]\d{8}$/.test(phone)) return res.status(400).json({ error: "bad" });
  if (!checkCode(email, code)) return res.status(400).json({ error: "code" });
  const { url, key } = env();
  if (!url || !key) return res.status(500).json({ error: "cfg", detail: "متغيرات SUPABASE_URL أو SUPABASE_SERVICE_ROLE_KEY ناقصة في Vercel" });
  try {
    const r = await fetch(url + "/auth/v1/admin/users", {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, email_confirm: true, user_metadata: role === "customer" ? { role, name, phone } : { role, name, wil, com, phone } }),
    });
    if (r.ok) return res.status(200).json({ ok: true });
    const j = await r.json().catch(() => ({}));
    if (j.error_code === "email_exists") return res.status(409).json({ error: "exists" });
    const d = String(j.msg || j.message || j.error_description || j.error || "").slice(0, 140);
    return res.status(502).json({ error: "db", detail: "Supabase " + r.status + (d ? ": " + d : "") });
  } catch (e) {
    return res.status(502).json({ error: "db", detail: "تعذّر الاتصال بـ Supabase" });
  }
};
