// خادم تحقق الهاتف عبر SMS — Node 18+ بدون مكتبات خارجية
// التشغيل: TWILIO_SID=... TWILIO_TOKEN=... TWILIO_FROM=+1... ALLOW_ORIGIN=https://موقعك node otp-server.js
const http = require("http"), crypto = require("crypto");
const PORT = process.env.PORT || 3000, ORIGIN = process.env.ALLOW_ORIGIN || "";
const store = new Map(); // phone -> {hash, exp, tries, last, day, sent}
const sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
const valid = (p) => /^0[5-7]\d{8}$/.test(p);

async function sendSms(phone, text) {
  // استبدل هذه الدالة بمزوّد SMS الذي تتعامل معه (Twilio مثال)
  const { TWILIO_SID: sid, TWILIO_TOKEN: tok, TWILIO_FROM: from } = process.env;
  const to = "+213" + phone.slice(1);
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(sid + ":" + tok).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ To: to, From: from, Body: text }),
  });
  if (!r.ok) throw new Error("sms");
}

function reply(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json", "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Headers": "Content-Type" });
  res.end(JSON.stringify(obj));
}

http.createServer((req, res) => {
  if (req.method === "OPTIONS") return reply(res, 204, {});
  if (req.method !== "POST") return reply(res, 404, {});
  let raw = "";
  req.on("data", (c) => { raw += c; if (raw.length > 2000) req.destroy(); });
  req.on("end", async () => {
    let b; try { b = JSON.parse(raw); } catch { return reply(res, 400, { error: "bad" }); }
    const phone = String(b.phone || ""), now = Date.now();
    if (!valid(phone)) return reply(res, 400, { error: "bad" });
    const e = store.get(phone) || { sent: 0, day: now, last: 0 };

    if (req.url === "/otp/send") {
      if (now - e.day > 864e5) { e.day = now; e.sent = 0; }
      if (now - e.last < 60e3 || e.sent >= 5) return reply(res, 429, { error: "rate" });
      const code = String(crypto.randomInt(100000, 1000000));
      try { await sendSms(phone, `رمز التحقق في سوق الجزائر: ${code}`); } catch { return reply(res, 502, { error: "sms" }); }
      Object.assign(e, { hash: sha(code), exp: now + 5 * 60e3, tries: 0, last: now, sent: e.sent + 1 });
      store.set(phone, e);
      return reply(res, 200, { ok: true });
    }

    if (req.url === "/otp/verify") {
      if (!e.hash || now > e.exp) return reply(res, 400, { error: "bad" });
      if (e.tries >= 3) { e.hash = null; return reply(res, 429, { error: "locked" }); }
      const ok = crypto.timingSafeEqual(Buffer.from(sha(String(b.code || ""))), Buffer.from(e.hash));
      if (!ok) { e.tries++; return reply(res, 400, { error: "bad" }); }
      e.hash = null; // الرمز يُستعمل مرة واحدة
      return reply(res, 200, { ok: true });
    }
    reply(res, 404, {});
  });
}).listen(PORT, () => console.log("OTP server on " + PORT));
