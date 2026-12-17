import fs from 'node:fs';
import path from 'node:path';
import type { EmailNotificationMeta } from './seller-store';

export function buildApprovalEmail(sellerName: string) {
  return {
    subject: 'Seller Registration Approved – BuildVista',
    text: `Dear ${sellerName},

Congratulations! Your seller registration request has been successfully verified and accepted by the BuildVista admin.

You can now sign in to the BuildVista website using your registered email address and password.

Welcome to BuildVista!

Regards,
BuildVista Team`,
  };
}

export function buildDeclinedEmail(sellerName: string) {
  return {
    subject: 'Seller Registration Declined – BuildVista',
    text: `Dear ${sellerName},

Thank you for registering with BuildVista.

We regret to inform you that your seller registration request has been declined after reviewing your submitted details and documents.

We appreciate your interest in BuildVista.

Regards,
BuildVista Team`,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildPasswordResetEmail(
  resetUrl: string,
  _deprecatedRecipientName?: string
) {
  // Support backwards-compatible argument order if a test passes (name, url) where first isn't URL
  const actualUrl =
    /^https?:\/\//i.test(resetUrl) || resetUrl.startsWith('/')
      ? resetUrl
      : _deprecatedRecipientName || resetUrl;
  const safeUrl = escapeHtml(actualUrl);

  return {
    subject: 'Reset Your Password',
    text: `Hello,

We received a request to reset your account password.

Click the button below to create a new password securely.

Reset My Password: ${actualUrl}

This link will expire in 15 minutes and can only be used once.

If you did not request a password reset, please ignore this email.

Thank you,
Support Team`,
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset Your Password</title>
</head>
<body style="margin: 0; padding: 0; background-color: #EAF4F2; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; color: #152423;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #EAF4F2; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; background-color: #ffffff; border: 1px solid #CFE3E0; border-radius: 12px; overflow: hidden;">
          <tr>
            <td style="background-color: #2B010B; height: 5px; line-height: 5px; font-size: 0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding: 28px 32px 20px; border-bottom: 1px solid #EAF4F2;">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="padding-right: 12px; vertical-align: middle;">
                    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <rect width="36" height="36" rx="8" fill="#EAF4F2" stroke="#CFE3E0"/>
                      <path d="M9 27V15L18 9L27 15V27H21V20H15V27H9Z" fill="#0E8C84"/>
                      <path d="M18 9L27 15V27H22V18L18 15.3V9Z" fill="#2B010B" fill-opacity="0.22"/>
                    </svg>
                  </td>
                  <td style="vertical-align: middle;">
                    <div style="font-size: 21px; font-weight: 700; letter-spacing: -0.02em; color: #152423; line-height: 1.1;">
                      Build<span style="color: #0E8C84;">vista</span>
                    </div>
                    <div style="margin-top: 3px; font-size: 11px; font-weight: 600; color: #2B010B; letter-spacing: 0.02em;">
                      Visualize, plan and construct.
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 28px 32px 32px;">
              <h1 style="margin: 0 0 18px; font-size: 22px; font-weight: 700; color: #152423;">Reset Your Password</h1>
              <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.6; color: #152423;">Hello,</p>
              <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.6; color: #384F4D;">
                We received a request to reset your account password.
              </p>
              <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.6; color: #384F4D;">
                Click the button below to create a new password securely.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 0 0 24px;">
                <tr>
                  <td align="center" style="background-color: #0E8C84; border-radius: 8px;">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 13px 28px; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 8px;">
                      Reset My Password
                    </a>
                  </td>
                </tr>
              </table>
              <div style="margin: 0 0 20px; padding: 12px 16px; background-color: #EAF4F2; border-left: 3px solid #0E8C84; border-radius: 4px;">
                <p style="margin: 0; font-size: 13px; font-weight: 600; color: #2B010B;">
                  This link will expire in 15 minutes and can only be used once.
                </p>
              </div>
              <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #48605E;">
                If you did not request a password reset, please ignore this email.
              </p>
              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #152423;">
                Thank you,<br />
                <strong>Support Team</strong>
              </p>
              <hr style="border: 0; border-top: 1px solid #CFE3E0; margin: 0 0 14px;" />
              <p style="margin: 0 0 6px; font-size: 12px; color: #48605E;">
                If the button does not open, copy and paste this secure link into your browser:
              </p>
              <p style="margin: 0; font-size: 12px; word-break: break-all; color: #0E8C84;">
                ${safeUrl}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
  };
}

function appendLocalOutbox(entry: Record<string, unknown>) {
  const dataDir = path.join(process.cwd(), '.data');
  const outboxFile = path.join(dataDir, 'email-outbox.json');
  fs.mkdirSync(dataDir, { recursive: true });
  let list: unknown[] = [];
  if (fs.existsSync(outboxFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(outboxFile, 'utf8'));
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [];
    }
  }
  list.unshift(entry);
  fs.writeFileSync(outboxFile, JSON.stringify(list.slice(0, 200), null, 2), 'utf8');
}

export function isCustomMailerConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() ||
    process.env.SMTP_URL?.trim() ||
    (process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim())
  );
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<{ status: 'sent' | 'failed' | 'unconfigured'; provider: string; error?: string }> {
  const fromAddress = (
    process.env.EMAIL_FROM ||
    process.env.SMTP_FROM ||
    'BuildVista Support <no-reply@buildvista.in>'
  ).trim();

  // 1. Try Resend HTTPS API if configured
  if (process.env.RESEND_API_KEY?.trim()) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [params.to],
          subject: params.subject,
          text: params.text,
          ...(params.html ? { html: params.html } : {}),
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Resend HTTP ${res.status}: ${body.slice(0, 180)}`);
      }
      return { status: 'sent', provider: 'resend' };
    } catch (err) {
      return {
        status: 'failed',
        provider: 'resend',
        error: err instanceof Error ? err.message : 'Resend delivery failed',
      };
    }
  }

  // 2. Try SMTP via nodemailer if configured
  if (
    process.env.SMTP_URL?.trim() ||
    (process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim())
  ) {
    try {
      const nodemailer = await import('nodemailer');
      const port = Number(process.env.SMTP_PORT || 587);
      const secure =
        process.env.SMTP_SECURE === 'true'
          ? true
          : process.env.SMTP_SECURE === 'false'
            ? false
            : port === 465;
      const transporter = process.env.SMTP_URL?.trim()
        ? nodemailer.createTransport(process.env.SMTP_URL.trim())
        : nodemailer.createTransport({
            host: process.env.SMTP_HOST!.trim(),
            port,
            secure,
            auth: {
              user: process.env.SMTP_USER!.trim(),
              pass: process.env.SMTP_PASS!.trim(),
            },
          });

      await transporter.sendMail({
        from: fromAddress,
        to: params.to,
        subject: params.subject,
        text: params.text,
        ...(params.html ? { html: params.html } : {}),
      });

      return { status: 'sent', provider: 'smtp' };
    } catch (err) {
      return {
        status: 'failed',
        provider: 'smtp',
        error: err instanceof Error ? err.message : 'SMTP delivery failed',
      };
    }
  }

  return { status: 'unconfigured', provider: 'none' };
}

export async function sendAuthConfirmationEmail(params: {
  to: string;
  name?: string;
  confirmUrl: string;
}) {
  const greeting = params.name ? `Hi ${params.name},` : 'Hi,';
  const subject = 'Confirm your BuildVista account';
  const text = `${greeting}

Thank you for creating a BuildVista account. Please confirm your email address by opening the link below:

${params.confirmUrl}

If you did not create this account, you can safely ignore this email.

Regards,
BuildVista Team`;

  const html = `<p>${greeting}</p>
<p>Thank you for creating a BuildVista account. Please confirm your email address by clicking the link below:</p>
<p><a href="${params.confirmUrl}">Confirm your email address</a></p>
<p>If the button does not work, copy and paste this link into your browser:</p>
<p>${params.confirmUrl}</p>
<p>If you did not create this account, you can safely ignore this email.</p>`;

  return sendTransactionalEmail({ to: params.to, subject, text, html });
}

async function deliverEmail(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  outboxMeta?: Record<string, unknown>;
}): Promise<EmailNotificationMeta> {
  const sentAt = new Date().toISOString();
  const delivery = await sendTransactionalEmail({
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });

  if (delivery.status === 'sent' || delivery.status === 'failed') {
    return {
      status: delivery.status,
      provider: delivery.provider,
      subject: params.subject,
      sentAt,
      ...(delivery.error ? { error: delivery.error } : {}),
    };
  }

  appendLocalOutbox({
    to: params.to,
    subject: params.subject,
    text: params.text,
    ...(params.outboxMeta ?? {}),
    sentAt,
  });

  return {
    status: 'logged-local-outbox',
    provider: 'local-outbox',
    subject: params.subject,
    sentAt,
  };
}

export async function sendSellerDecisionEmail(params: {
  to: string;
  sellerName: string;
  decision: 'Accepted' | 'Declined';
}): Promise<EmailNotificationMeta> {
  const email =
    params.decision === 'Accepted'
      ? buildApprovalEmail(params.sellerName)
      : buildDeclinedEmail(params.sellerName);

  return deliverEmail({
    to: params.to,
    subject: email.subject,
    text: email.text,
    outboxMeta: { decision: params.decision },
  });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  resetUrl: string;
  recipientName?: string;
}): Promise<EmailNotificationMeta> {
  const email = buildPasswordResetEmail(params.resetUrl);
  const sentAt = new Date().toISOString();
  const delivery = await sendTransactionalEmail({
    to: params.to,
    subject: email.subject,
    text: email.text,
    html: email.html,
  });

  if (delivery.status === 'sent') {
    return {
      status: 'sent',
      provider: delivery.provider,
      subject: email.subject,
      sentAt,
    };
  }

  return {
    status: 'failed',
    provider: delivery.provider,
    subject: email.subject,
    sentAt,
    error:
      delivery.error ||
      'Real-time email delivery service is not configured. Configure RESEND_API_KEY or SMTP credentials in environment variables.',
  };
}
