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

function appendLocalOutbox(entry: {
  to: string;
  subject: string;
  text: string;
  decision: 'Accepted' | 'Declined';
  sentAt: string;
}) {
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
  const fromAddress = process.env.SMTP_FROM || 'BuildVista <no-reply@buildvista.in>';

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
      const transporter = process.env.SMTP_URL?.trim()
        ? nodemailer.createTransport(process.env.SMTP_URL.trim())
        : nodemailer.createTransport({
            host: process.env.SMTP_HOST!.trim(),
            port: Number(process.env.SMTP_PORT || 587),
            secure: process.env.SMTP_SECURE === 'true',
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

export async function sendPasswordResetEmail(params: {
  to: string;
  resetUrl: string;
}) {
  const subject = 'Reset your BuildVista password';
  const text = `Hi,

We received a request to reset the password for your BuildVista account. Open the link below to set a new password:

${params.resetUrl}

If you did not request a password reset, you can safely ignore this email.

Regards,
BuildVista Team`;

  const html = `<p>Hi,</p>
<p>We received a request to reset the password for your BuildVista account. Click the link below to set a new password:</p>
<p><a href="${params.resetUrl}">Reset your password</a></p>
<p>If the button does not work, copy and paste this link into your browser:</p>
<p>${params.resetUrl}</p>
<p>If you did not request a password reset, you can safely ignore this email.</p>`;

  return sendTransactionalEmail({ to: params.to, subject, text, html });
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
  const sentAt = new Date().toISOString();

  const delivery = await sendTransactionalEmail({
    to: params.to,
    subject: email.subject,
    text: email.text,
  });

  if (delivery.status === 'sent' || delivery.status === 'failed') {
    return {
      status: delivery.status,
      provider: delivery.provider,
      subject: email.subject,
      sentAt,
      ...(delivery.error ? { error: delivery.error } : {}),
    };
  }

  // 3. Fallback: persist exact notification to local server outbox when no email provider env is set
  appendLocalOutbox({
    to: params.to,
    subject: email.subject,
    text: email.text,
    decision: params.decision,
    sentAt,
  });

  return {
    status: 'logged-local-outbox',
    provider: 'local-outbox',
    subject: email.subject,
    sentAt,
  };
}
