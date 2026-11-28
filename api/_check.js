// التحقق من رمز البريد (نفس منطق verify.js) لاستعماله في register.js وreset.js
const crypto = require("crypto");
const { current, codeFor } = require("./_otp");
module.exports = function checkCode(email, code) {
  if (!/^\d{6}$/.test(code) || !process.env.OTP_SECRET) return false;
  const w = current();
  return [w, w - 1].some((x) => crypto.timingSafeEqual(Buffer.from(codeFor(email, x)), Buffer.from(code)));
};
