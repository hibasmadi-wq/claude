const nodemailer = require('nodemailer');

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT || '587'),
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
}

function formatDate(dateStr) {
  if (!dateStr) return 'Flexible — start anytime';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function formatCurrency(amount, currency = 'usd') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase()
  }).format(amount);
}

async function sendConfirmation(order) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('Email not configured — skipping confirmation email');
    return { skipped: true };
  }

  const transporter = createTransporter();
  const siteName = process.env.SITE_NAME || 'AI Academy';
  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Enrollment Confirmed — ${siteName}</title>
</head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif;background:#f4f6ff;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6ff;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(99,102,241,0.1);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%);padding:40px 40px 36px;text-align:center;">
              <div style="font-size:36px;margin-bottom:8px;">🎓</div>
              <h1 style="color:#ffffff;margin:0;font-size:26px;font-weight:700;letter-spacing:-0.5px;">${siteName}</h1>
              <p style="color:rgba(255,255,255,0.85);margin:8px 0 0;font-size:14px;">You're officially enrolled!</p>
            </td>
          </tr>

          <!-- Success banner -->
          <tr>
            <td style="background:#f0fdf4;padding:20px 40px;text-align:center;border-bottom:1px solid #dcfce7;">
              <span style="color:#16a34a;font-size:22px;">✓</span>
              <span style="color:#15803d;font-weight:600;font-size:16px;margin-left:8px;">Payment Confirmed</span>
            </td>
          </tr>

          <!-- Greeting -->
          <tr>
            <td style="padding:36px 40px 24px;">
              <p style="color:#1e1b4b;font-size:18px;margin:0 0 8px;font-weight:600;">Hi ${order.studentName}! 👋</p>
              <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0;">
                Congratulations on taking this step in your AI journey. Your enrollment in
                <strong style="color:#6366f1;">${order.courseName}</strong> is confirmed and we can't wait to see what you build!
              </p>
            </td>
          </tr>

          <!-- Order details card -->
          <tr>
            <td style="padding:0 40px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8f7ff;border-radius:12px;border:1px solid #e0e7ff;overflow:hidden;">
                <tr>
                  <td style="padding:20px 24px;border-bottom:1px solid #e0e7ff;">
                    <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#6366f1;font-weight:600;">Enrollment Summary</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:20px 24px;">
                    <table width="100%">
                      <tr>
                        <td style="color:#6b7280;font-size:14px;padding:6px 0;">Course</td>
                        <td style="color:#1e1b4b;font-size:14px;font-weight:600;text-align:right;padding:6px 0;">${order.courseName}</td>
                      </tr>
                      <tr>
                        <td style="color:#6b7280;font-size:14px;padding:6px 0;">Start Date</td>
                        <td style="color:#1e1b4b;font-size:14px;font-weight:600;text-align:right;padding:6px 0;">${formatDate(order.courseDate)}</td>
                      </tr>
                      <tr>
                        <td style="color:#6b7280;font-size:14px;padding:6px 0;">Order ID</td>
                        <td style="color:#1e1b4b;font-size:13px;font-family:monospace;text-align:right;padding:6px 0;">${order.orderId.slice(0, 8).toUpperCase()}</td>
                      </tr>
                      <tr>
                        <td style="color:#6b7280;font-size:14px;padding:6px 0;border-top:1px solid #e0e7ff;">Amount Paid</td>
                        <td style="color:#16a34a;font-size:16px;font-weight:700;text-align:right;padding:6px 0;border-top:1px solid #e0e7ff;">${formatCurrency(order.price, order.currency)}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- What happens next -->
          <tr>
            <td style="padding:0 40px 32px;">
              <p style="color:#1e1b4b;font-size:16px;font-weight:600;margin:0 0 16px;">What happens next?</p>
              <table width="100%">
                <tr>
                  <td style="width:36px;vertical-align:top;padding:4px 0;">
                    <div style="width:28px;height:28px;background:#6366f1;border-radius:50%;text-align:center;line-height:28px;color:white;font-size:13px;font-weight:700;">1</div>
                  </td>
                  <td style="padding:4px 0 4px 12px;color:#4b5563;font-size:14px;line-height:1.5;">
                    <strong style="color:#1e1b4b;">Access your course dashboard</strong><br>
                    Log in at <a href="${baseUrl}" style="color:#6366f1;">${baseUrl}</a> using your email.
                  </td>
                </tr>
                <tr><td colspan="2" style="height:12px;"></td></tr>
                <tr>
                  <td style="width:36px;vertical-align:top;padding:4px 0;">
                    <div style="width:28px;height:28px;background:#8b5cf6;border-radius:50%;text-align:center;line-height:28px;color:white;font-size:13px;font-weight:700;">2</div>
                  </td>
                  <td style="padding:4px 0 4px 12px;color:#4b5563;font-size:14px;line-height:1.5;">
                    <strong style="color:#1e1b4b;">Join your community</strong><br>
                    An invite link to your cohort's private community will arrive within 24 hours.
                  </td>
                </tr>
                <tr><td colspan="2" style="height:12px;"></td></tr>
                <tr>
                  <td style="width:36px;vertical-align:top;padding:4px 0;">
                    <div style="width:28px;height:28px;background:#ec4899;border-radius:50%;text-align:center;line-height:28px;color:white;font-size:13px;font-weight:700;">3</div>
                  </td>
                  <td style="padding:4px 0 4px 12px;color:#4b5563;font-size:14px;line-height:1.5;">
                    <strong style="color:#1e1b4b;">Start learning</strong><br>
                    ${order.courseDate ? `Your cohort begins on ${formatDate(order.courseDate)}.` : 'You can start immediately at your own pace.'}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA Button -->
          <tr>
            <td style="padding:0 40px 40px;text-align:center;">
              <a href="${baseUrl}" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:50px;font-size:15px;font-weight:600;letter-spacing:0.3px;">
                Go to My Dashboard →
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f8f7ff;padding:24px 40px;text-align:center;border-top:1px solid #e0e7ff;">
              <p style="margin:0 0 8px;color:#6b7280;font-size:13px;">
                Questions? Reply to this email or visit our
                <a href="${baseUrl}#contact" style="color:#6366f1;text-decoration:none;">support page</a>.
              </p>
              <p style="margin:0;color:#9ca3af;font-size:12px;">
                © ${new Date().getFullYear()} ${siteName}. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `
Hi ${order.studentName},

Your enrollment in "${order.courseName}" is confirmed! 🎉

ORDER DETAILS:
- Course: ${order.courseName}
- Start Date: ${formatDate(order.courseDate)}
- Amount Paid: ${formatCurrency(order.price, order.currency)}
- Order ID: ${order.orderId.slice(0, 8).toUpperCase()}

NEXT STEPS:
1. Access your course at: ${baseUrl}
2. A community invite will arrive within 24 hours.
3. ${order.courseDate ? `Your cohort begins on ${formatDate(order.courseDate)}.` : 'Start immediately at your own pace.'}

Questions? Reply to this email.

— The ${siteName} Team
`;

  const info = await transporter.sendMail({
    from: `"${process.env.EMAIL_FROM_NAME || siteName}" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
    to: order.studentEmail,
    subject: `🎓 You're enrolled in ${order.courseName}! — ${siteName}`,
    text,
    html
  });

  return info;
}

module.exports = { sendConfirmation };
