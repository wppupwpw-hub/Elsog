// دوال مشتركة (الملفات التي تبدأ بـ _ لا تُنشر كمسارات)
const crypto = require("crypto");
const W = 5 * 60e3; // نافذة 5 دقائق
const valid = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 120;
const norm = (e) => String(e || "").trim().toLowerCase();
const current = () => Math.floor(Date.now() / W);
function codeFor(email, win) {
  const h = crypto.createHmac("sha256", process.env.OTP_SECRET).update(email + "|" + win).digest();
  return String(h.readUInt32BE(0) % 1000000).padStart(6, "0");
}
module.exports = { valid, norm, current, codeFor };
