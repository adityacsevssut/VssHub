import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import AppError from '../utils/AppError.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isEmailProviderConfigured() {
  if (!env.EMAIL_FROM) return false;
  if (env.EMAIL_PROVIDER === 'sendgrid') return Boolean(env.SENDGRID_API_KEY);
  return Boolean(env.BREVO_API_KEY);
}

function buildOtpEmailContent({ fullName, otp, expiresMinutes }) {
  const safeName = escapeHtml(fullName || 'there');
  const safeOtp = escapeHtml(otp);
  const subject = `${otp} is your FYVORA password reset OTP`;

  const text = [
    `Hi ${fullName || 'there'},`,
    '',
    `Your FYVORA password reset OTP is: ${otp}`,
    `This code expires in ${expiresMinutes} minutes.`,
    '',
    'Never share this OTP with anyone. If you did not request a password reset, you can safely ignore this email.',
    '',
    '— FYVORA',
  ].join('\n');

  const html = `
<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f4f8f7;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #dceae8;border-radius:14px;overflow:hidden;">
      <div style="height:5px;background:linear-gradient(90deg,#2f7572,#5cbdb9,#fbe3e8);"></div>
      <div style="padding:28px 32px;">
        <p style="margin:0 0 18px;font-size:18px;font-weight:700;letter-spacing:0.18em;color:#2f7572;">FYVORA</p>
        <h1 style="margin:0 0 10px;font-size:20px;font-weight:700;color:#0f172a;">Reset your password</h1>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
          Hi ${safeName}, use the 6-digit verification code below to set or reset your FYVORA password.
        </p>
        <div style="margin:0 0 20px;padding:16px;text-align:center;background:#fafdfd;border:1px solid #cfe2df;border-radius:10px;">
          <span style="font-size:30px;font-weight:700;letter-spacing:0.32em;color:#2f7572;">${safeOtp}</span>
        </div>
        <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#475569;">
          This code expires in <strong>${expiresMinutes} minutes</strong>. Never share it with anyone.
        </p>
        <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
          If you did not request this email, you can safely ignore it — your account stays protected.
        </p>
      </div>
    </div>
  </body>
</html>`.trim();

  return { subject, text, html };
}

async function sendViaBrevo({ to, toName, subject, text, html }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': env.BREVO_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: env.EMAIL_FROM_NAME, email: env.EMAIL_FROM },
        to: [{ email: to, name: toName || to }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      logger.error(
        { provider: 'brevo', status: res.status, body: errBody.slice(0, 300) },
        'Brevo OTP email send failed'
      );
      throw new AppError('Failed to send OTP email. Please try again shortly.', 502, 'EMAIL_SEND_FAILED');
    }
  } finally {
    clearTimeout(timeout);
  }
}

async function sendViaSendGrid({ to, toName, subject, text, html }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.SENDGRID_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to, name: toName || to }] }],
        from: { email: env.EMAIL_FROM, name: env.EMAIL_FROM_NAME },
        subject,
        content: [
          { type: 'text/plain', value: text },
          { type: 'text/html', value: html },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      logger.error(
        { provider: 'sendgrid', status: res.status, body: errBody.slice(0, 300) },
        'SendGrid OTP email send failed'
      );
      throw new AppError('Failed to send OTP email. Please try again shortly.', 502, 'EMAIL_SEND_FAILED');
    }
  } finally {
    clearTimeout(timeout);
  }
}

export async function sendPasswordResetOtpEmail({ to, fullName, otp, expiresMinutes }) {
  if (!isEmailProviderConfigured()) {
    throw new AppError(
      `Email OTP service (${env.EMAIL_PROVIDER}) is not configured on the server yet.`,
      503,
      'EMAIL_NOT_CONFIGURED'
    );
  }

  const content = buildOtpEmailContent({ fullName, otp, expiresMinutes });
  if (env.EMAIL_PROVIDER === 'sendgrid') {
    await sendViaSendGrid({ to, toName: fullName, ...content });
  } else {
    await sendViaBrevo({ to, toName: fullName, ...content });
  }
}
