// يقرأ إعدادات Supabase من متغيرات Vercel، ويقبل الرابط حتى لو لُصق مع /rest/v1/ في آخره.
module.exports = function env() {
  let url = String(process.env.SUPABASE_URL || "").trim();
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  try { url = new URL(url).origin; } catch (e) { url = ""; }
  return { url, key };
};
