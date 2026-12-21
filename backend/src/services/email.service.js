import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const smtpPassword = env.SMTP_PASSWORD ? env.SMTP_PASSWORD.replace(/\s+/g, '') : undefined;

const transporter = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: smtpPassword } : undefined,
    })
  : null;

export function isEmailConfigured() {
  return Boolean(transporter);
}

export async function verifySmtpConnection() {
  if (!transporter) return false;
  await transporter.verify();
  return true;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendEmail({ to, subject, text, html, replyTo }) {
  if (transporter) {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      ...(replyTo ? { replyTo } : {}),
      to,
      subject,
      text,
      ...(html ? { html } : {}),
    });
    return;
  }

  if (env.NODE_ENV === 'production') {
    throw new Error('Email is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASSWORD.');
  }

  // Development/test without SMTP_HOST: print email contents in the backend console.
  console.info(`\n--- Email not sent (no SMTP_HOST set) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n---\n`);
}

export function sendPasswordResetEmail({ to, fullName, otp, resetUrl }) {
  const safeName = escapeHtml(fullName || 'Customer');
  const safeOtp = escapeHtml(otp);
  const safeUrl = escapeHtml(resetUrl);

  const text = [
    `Hello ${fullName},`,
    '',
    'Use this 6-digit verification code to reset your CK Medical password:',
    '',
    `Verification Code: ${otp}`,
    '',
    'Or open this reset link:',
    resetUrl,
    '',
    'This code expires in 15 minutes.',
    'If you did not request this, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="margin:0;padding:24px;background-color:#f6f8f5;font-family:Segoe UI,Arial,sans-serif;color:#0f2a1d;">
      <div style="max-width:520px;margin:0 auto;border:1px solid #aec3b0;border-radius:16px;background-color:#ffffff;padding:28px;">
        <div style="font-size:18px;font-weight:700;color:#0f2a1d;margin-bottom:4px;">CK Medical</div>
        <div style="font-size:13px;color:#375534;margin-bottom:20px;">Password Reset Verification</div>

        <p style="margin:0 0 14px;font-size:15px;line-height:1.5;color:#0f2a1d;">
          Hello <strong>${safeName}</strong>,
        </p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#375534;">
          Enter the 6-digit verification code below to reset your CK Medical password:
        </p>

        <div style="background-color:#e3eed4;border:1px solid #aec3b0;border-radius:12px;padding:18px;text-align:center;margin-bottom:18px;">
          <div style="font-family:Consolas,Monaco,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#0f2a1d;">
            ${safeOtp}
          </div>
          <div style="margin-top:6px;font-size:12px;color:#375534;">Valid for 15 minutes</div>
        </div>

        <p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#375534;">
          Or click the button below to reset directly:
        </p>
        <div style="margin-bottom:20px;">
          <a href="${safeUrl}" style="display:inline-block;background-color:#0f2a1d;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:11px 20px;border-radius:10px;">
            Reset Password
          </a>
        </div>

        <p style="margin:0;font-size:12px;line-height:1.5;color:#5b7060;border-top:1px solid #dce5da;padding-top:14px;">
          If you did not request a password reset, you can safely ignore this email.
        </p>
      </div>
    </div>
  `.trim();

  return sendEmail({
    to,
    subject: `${otp} is your CK Medical verification code`,
    text,
    html,
  });
}

export function sendPasswordChangeOtpEmail({ to, fullName, otp }) {
  const safeName = escapeHtml(fullName || 'Customer');
  const safeOtp = escapeHtml(otp);

  const text = [
    `Hello ${fullName},`,
    '',
    'Use this 6-digit verification code to confirm your CK Medical password change:',
    '',
    `Verification Code: ${otp}`,
    '',
    'This code expires in 15 minutes.',
    'If you did not try to change your password, please secure your account immediately.',
  ].join('\n');

  const html = `
    <div style="margin:0;padding:24px;background-color:#f6f8f5;font-family:Segoe UI,Arial,sans-serif;color:#0f2a1d;">
      <div style="max-width:520px;margin:0 auto;border:1px solid #aec3b0;border-radius:16px;background-color:#ffffff;padding:28px;">
        <div style="font-size:18px;font-weight:700;color:#0f2a1d;margin-bottom:4px;">CK Medical</div>
        <div style="font-size:13px;color:#375534;margin-bottom:20px;">Password Change Verification</div>

        <p style="margin:0 0 14px;font-size:15px;line-height:1.5;color:#0f2a1d;">
          Hello <strong>${safeName}</strong>,
        </p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#375534;">
          Enter the 6-digit verification code below in your profile settings to finish changing your password:
        </p>

        <div style="background-color:#e3eed4;border:1px solid #aec3b0;border-radius:12px;padding:18px;text-align:center;margin-bottom:18px;">
          <div style="font-family:Consolas,Monaco,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#0f2a1d;">
            ${safeOtp}
          </div>
          <div style="margin-top:6px;font-size:12px;color:#375534;">Valid for 15 minutes</div>
        </div>

        <p style="margin:0;font-size:12px;line-height:1.5;color:#5b7060;border-top:1px solid #dce5da;padding-top:14px;">
          If you did not initiate this change, do not share this code and update your password right away.
        </p>
      </div>
    </div>
  `.trim();

  return sendEmail({
    to,
    subject: `${otp} is your CK Medical password change code`,
    text,
    html,
  });
}

export function sendRefillReminderEmail({
  to,
  fullName,
  orderNumber,
  medicinesText,
  reorderUrl,
  storeName = 'CK Medical',
  helplinePhone,
  replyTo,
  daysSinceOrder = 25,
  elapsedLabel,
}) {
  const safeName = escapeHtml(fullName || 'Customer');
  const safeStore = escapeHtml(storeName || 'CK Medical');
  const safeOrderNumber = escapeHtml(orderNumber || 'your recent order');
  const safeMeds = escapeHtml(medicinesText || 'your regular medicines');
  const safeUrl = escapeHtml(reorderUrl);
  const safePhone = helplinePhone ? escapeHtml(helplinePhone) : null;
  const durationText = elapsedLabel || `${daysSinceOrder} days`;
  const safeDuration = escapeHtml(durationText);

  const text = [
    `Hello ${fullName || 'Customer'},`,
    '',
    `It has been ${durationText} since your medicine order (${orderNumber}) from ${storeName}.`,
    `Medicines from your last order: ${medicinesText || 'Your regular medicines'}`,
    '',
    'Need a refill? Click the link below to repeat your order in seconds:',
    reorderUrl,
    '',
    helplinePhone ? `Store Helpline / WhatsApp: ${helplinePhone}` : '',
    `Thank you for trusting ${storeName}.`,
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="margin:0;padding:24px;background-color:#f6f8f5;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0f2a1d;">
      <div style="max-width:540px;margin:0 auto;border:1px solid #dce5da;border-radius:16px;background-color:#ffffff;overflow:hidden;">
        <div style="height:6px;background:linear-gradient(90deg,#0f2a1d,#375534,#6b9071);"></div>
        <div style="padding:28px;">
          <div style="display:inline-block;background-color:#e3eed4;color:#0f2a1d;border:1px solid #aec3b0;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:600;margin-bottom:14px;">
            ${safeStore} • Medicine Refill Reminder
          </div>

          <h1 style="margin:0 0 10px;font-size:20px;line-height:1.3;color:#0f2a1d;">
            Time to refill your medicines, ${safeName}
          </h1>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#375534;">
            It has been <strong>${safeDuration}</strong> since your order <strong>${safeOrderNumber}</strong>. To help you stay on track with your treatment without running out, you can repeat your prescription in one click.
          </p>

          <div style="background-color:#e3eed4;border:1px solid #aec3b0;border-radius:12px;padding:16px;margin-bottom:20px;">
            <div style="font-size:12px;font-weight:600;color:#375534;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:6px;">
              Medicines from last order
            </div>
            <div style="font-size:14px;line-height:1.5;color:#0f2a1d;font-weight:500;">
              ${safeMeds}
            </div>
          </div>

          <div style="margin-bottom:22px;">
            <a href="${safeUrl}" style="display:inline-block;background-color:#0f2a1d;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 22px;border-radius:10px;">
              Repeat My Order Now →
            </a>
          </div>

          <p style="margin:0;font-size:12px;line-height:1.5;color:#5b7060;border-top:1px solid #dce5da;padding-top:14px;">
            ${safePhone ? `Need changes or want to add a new medicine? Call/WhatsApp us at <strong>${safePhone}</strong>.<br/>` : ''}
            “We are only instruments of God; He is the ultimate healer.”
          </p>
        </div>
      </div>
    </div>
  `.trim();

  return sendEmail({
    to,
    replyTo,
    subject: `Medicine Refill Reminder (${orderNumber}) — ${storeName}`,
    text,
    html,
  });
}

export function sendRiderWelcomeEmail({ to, fullName, riderId, phone, temporaryPassword, loginUrl }) {
  const safeName = escapeHtml(fullName || 'Rider');
  const safeId = escapeHtml(riderId);
  const safePhone = escapeHtml(phone);
  const safePassword = escapeHtml(temporaryPassword);
  const safeUrl = escapeHtml(loginUrl);

  const text = [
    `Hello ${fullName},`,
    '',
    'Your CK Medical delivery rider account is ready!',
    '',
    `Rider ID: ${riderId}`,
    `Login Mobile: ${phone}`,
    `Password: ${temporaryPassword}`,
    `Login Portal: ${loginUrl}`,
    '',
    'Keep these details safe and do not share them with anyone.',
  ].join('\n');

  const html = `
    <div style="margin:0;padding:24px;background-color:#f6f8f5;font-family:Segoe UI,Arial,sans-serif;color:#0f2a1d;">
      <div style="max-width:520px;margin:0 auto;border:1px solid #dde5db;border-radius:16px;background-color:#ffffff;padding:28px;">
        <div style="font-size:18px;font-weight:700;color:#0f2a1d;margin-bottom:4px;">CK Medical</div>
        <div style="font-size:13px;color:#526758;margin-bottom:20px;">Delivery Rider Account Created</div>

        <p style="margin:0 0 14px;font-size:15px;line-height:1.5;">
          Hello <strong>${safeName}</strong>,
        </p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#526758;">
          Your delivery rider account for CK Medical has been set up by the store admin. Use the details below to sign in:
        </p>

        <div style="background-color:#e3eed4;border:1px solid #aec3b0;border-radius:12px;padding:16px 18px;margin-bottom:20px;font-size:14px;line-height:1.8;">
          <div><strong>Rider ID:</strong> <span style="font-family:Consolas,Monaco,monospace;">${safeId}</span></div>
          <div><strong>Mobile Number:</strong> ${safePhone}</div>
          <div><strong>Password:</strong> <span style="font-family:Consolas,Monaco,monospace;font-weight:700;">${safePassword}</span></div>
        </div>

        <div style="margin-bottom:20px;">
          <a href="${safeUrl}" style="display:inline-block;background-color:#0f2a1d;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:11px 22px;border-radius:10px;">
            Open Rider Login Portal
          </a>
        </div>

        <p style="margin:0;font-size:12px;line-height:1.5;color:#526758;border-top:1px solid #dde5db;padding-top:14px;">
          Please keep your login details private and contact the pharmacy if you need help signing in.
        </p>
      </div>
    </div>
  `.trim();

  return sendEmail({
    to,
    subject: `Your CK Medical Rider Login (${riderId})`,
    text,
    html,
  });
}
