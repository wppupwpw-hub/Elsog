// يغيّر كلمة سر التاجر بعد التحقق من رمز Brevo المرسل إلى بريده.
const { valid, norm } = require("./_otp");
const checkCode = require("./_check");
const env = require("./_sb");
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "bad" });
  const b = req.body || {};
  const email = norm(b.email), code = String(b.code || ""), password = String(b.password || "");
  if (!valid(email) || password.length < 8 || password.length > 72) return res.status(400).json({ error: "bad" });
  if (!checkCode(email, code)) return res.status(400).json({ error: "code" });
  const { url, key } = env();
  if (!url || !key) return res.status(500).json({ error: "cfg", detail: "متغيرات SUPABASE_URL أو SUPABASE_SERVICE_ROLE_KEY ناقصة في Vercel" });
  const h = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
  try {
    const f = await fetch(url + "/rest/v1/rpc/user_id_by_email", { method: "POST", headers: h, body: JSON.stringify({ p_email: email }) });
    const id = f.ok ? await f.json() : null;
    if (!id || typeof id !== "string") return res.status(400).json({ error: "bad" });
    const u = await fetch(url + "/auth/v1/admin/users/" + id, { method: "PUT", headers: h, body: JSON.stringify({ password }) });
    return u.ok ? res.status(200).json({ ok: true }) : res.status(502).json({ error: "db", detail: "Supabase " + u.status });
  } catch (e) {
    return res.status(502).json({ error: "db", detail: "تعذّر الاتصال بـ Supabase" });
  }
};
