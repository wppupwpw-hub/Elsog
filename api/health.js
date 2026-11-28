// أداة تشخيص مؤقتة: تعرض هل المتغيرات موجودة وهل يستجيب Supabase. لا تعرض أي قيمة سرية.
// افتح /api/health في المتصفح، ثم احذف هذا الملف من المستودع بعد حل المشكلة.
const env = require("./_sb");
module.exports = async (req, res) => {
  const { url, key } = env();
  const out = {
    SUPABASE_URL: !!url,
    SERVICE_KEY: !!key,
    key_type: !key ? null : key.startsWith("sb_secret_") ? "sb_secret (ok)" : key.startsWith("sb_publishable_") ? "PUBLISHABLE (wrong, need secret/service_role)" : key.startsWith("eyJ") ? "jwt (ok if service_role)" : "unknown",
    OTP_SECRET: !!process.env.OTP_SECRET,
    BREVO_API_KEY: !!process.env.BREVO_API_KEY,
    MAIL_FROM: !!process.env.MAIL_FROM,
  };
  if (url && key) {
    const h = { apikey: key, Authorization: "Bearer " + key };
    try {
      out.tables_status = (await fetch(url + "/rest/v1/shops?select=id&limit=1", { headers: h })).status;      // 200 = ok, 404 = tables missing, 401 = bad key
      out.auth_admin_status = (await fetch(url + "/auth/v1/admin/users?per_page=1", { headers: h })).status;   // 200 = ok, 401/403 = bad key
      out.rpc_status = (await fetch(url + "/rest/v1/rpc/user_id_by_email", { method: "POST", headers: { ...h, "Content-Type": "application/json" }, body: JSON.stringify({ p_email: "nobody@example.com" }) })).status; // 200 = ok
    } catch (e) { out.network = "failed"; }
  }
  res.status(200).json(out);
};
