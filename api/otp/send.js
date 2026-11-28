// يرسل رمز التحقق إلى البريد عبر Brevo. الرمز مشتق من سرّ الخادم والوقت، فلا حاجة لقاعدة بيانات.
const { valid, norm, current, codeFor } = require("../_otp");
module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "bad" });
  const email = norm(req.body && req.body.email);
  if (!valid(email)) return res.status(400).json({ error: "bad" });
  const { OTP_SECRET, BREVO_API_KEY, MAIL_FROM } = process.env;
  if (!OTP_SECRET || !BREVO_API_KEY || !MAIL_FROM) return res.status(500).json({ error: "cfg" });
  const code = codeFor(email, current());
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { name: "سوق الجزائر", email: MAIL_FROM },
        to: [{ email }],
        subject: "رمز التحقق في سوق الجزائر",
        textContent: `رمز التحقق الخاص بك: ${code}\nالرمز صالح لدقائق قليلة. إن لم تطلبه فتجاهل هذه الرسالة.`,
      }),
    });
    if (!r.ok) return res.status(502).json({ error: "mail" });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ error: "mail" });
  }
};
