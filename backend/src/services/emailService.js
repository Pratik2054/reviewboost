const nodemailer = require('nodemailer');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;

  transporter = nodemailer.createTransport({
    host:   SMTP_HOST,
    port:   parseInt(SMTP_PORT || '587'),
    secure: parseInt(SMTP_PORT || '587') === 465,
    auth:   { user: SMTP_USER, pass: SMTP_PASS },
  });
  return transporter;
};

exports.sendWeeklyInsight = async ({ toEmail, ownerName, shopName, insight }) => {
  const t = getTransporter();
  if (!t) {
    console.log('[Email] SMTP not configured — skipping weekly insight for', shopName);
    return;
  }

  const { summary, highlights = [], concerns = [], suggestion = '' } = insight;

  const highlightRows = highlights.map(h =>
    `<li style="margin-bottom:6px;color:#065f46;">✅ ${h}</li>`
  ).join('');

  const concernRows = concerns.map(c =>
    `<li style="margin-bottom:6px;color:#9a3412;">⚠️ ${c}</li>`
  ).join('');

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F5F7FF;font-family:'Segoe UI',Arial,sans-serif;">
  <div style="max-width:580px;margin:32px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
    <!-- Header -->
    <div style="background:linear-gradient(135deg,#4F46E5,#7C3AED);padding:32px 32px 24px;text-align:center;">
      <div style="font-size:28px;margin-bottom:8px;">⭐</div>
      <div style="color:#fff;font-size:20px;font-weight:700;letter-spacing:-0.3px;">ReviewBoost</div>
      <div style="color:rgba(255,255,255,0.75);font-size:13px;margin-top:4px;">Weekly Insight Report</div>
    </div>
    <!-- Body -->
    <div style="padding:32px;">
      <p style="color:#374151;font-size:15px;margin:0 0 6px;">Hi ${ownerName},</p>
      <p style="color:#64748B;font-size:14px;margin:0 0 24px;">Here's your weekly review summary for <strong style="color:#0F172A;">${shopName}</strong>.</p>

      <!-- Summary -->
      <div style="background:#F8FAFF;border-left:4px solid #6366F1;border-radius:0 12px 12px 0;padding:16px 20px;margin-bottom:24px;">
        <div style="font-size:12px;font-weight:700;color:#6366F1;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">Overall Insight</div>
        <p style="color:#1E293B;font-size:14px;line-height:1.6;margin:0;">${summary}</p>
      </div>

      ${highlightRows ? `
      <!-- Highlights -->
      <div style="margin-bottom:20px;">
        <div style="font-size:12px;font-weight:700;color:#059669;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">What's Working</div>
        <ul style="margin:0;padding-left:18px;">${highlightRows}</ul>
      </div>` : ''}

      ${concernRows ? `
      <!-- Concerns -->
      <div style="margin-bottom:20px;">
        <div style="font-size:12px;font-weight:700;color:#DC2626;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">Areas to Improve</div>
        <ul style="margin:0;padding-left:18px;">${concernRows}</ul>
      </div>` : ''}

      ${suggestion ? `
      <!-- Tip -->
      <div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
        <div style="font-size:12px;font-weight:700;color:#D97706;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">💡 This Week's Tip</div>
        <p style="color:#92400E;font-size:14px;margin:0;">${suggestion}</p>
      </div>` : ''}

      <a href="${(process.env.FRONTEND_URL || 'http://localhost:3001').split(',')[0].trim()}/dashboard"
         style="display:block;background:linear-gradient(135deg,#4F46E5,#7C3AED);color:#fff;text-decoration:none;text-align:center;padding:14px 24px;border-radius:12px;font-weight:700;font-size:15px;">
        View Full Dashboard →
      </a>
    </div>
    <!-- Footer -->
    <div style="background:#F8FAFF;padding:16px 32px;text-align:center;border-top:1px solid #E2E8F0;">
      <p style="color:#94A3B8;font-size:11px;margin:0;">ReviewBoost · You're receiving this because you registered as a shop owner.</p>
    </div>
  </div>
</body>
</html>`;

  try {
    await t.sendMail({
      from:    `"ReviewBoost" <${process.env.SMTP_USER}>`,
      to:      toEmail,
      subject: `📊 Weekly Insight: ${shopName}`,
      html,
    });
    console.log(`[Email] Weekly insight sent to ${toEmail} for ${shopName}`);
  } catch (err) {
    console.error(`[Email] Failed to send to ${toEmail}:`, err.message);
  }
};
