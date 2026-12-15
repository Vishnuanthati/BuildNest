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
  const fromAddress = process.env.SMTP_FROM || 'BuildVista <no-reply@buildvista.in>';

  // 1. Try Resend HTTPS API if configured
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [params.to],
          subject: email.subject,
          text: email.text,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Resend HTTP ${res.status}: ${body.slice(0, 180)}`);
      }
      return {
        status: 'sent',
        provider: 'resend',
        subject: email.subject,
        sentAt,
      };
    } catch (err) {
      return {
        status: 'failed',
        provider: 'resend',
        subject: email.subject,
        sentAt,
        error: err instanceof Error ? err.message : 'Resend delivery failed',
      };
    }
  }

  // 2. Try SMTP via nodemailer if configured
  if (
    process.env.SMTP_URL ||
    (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
  ) {
    try {
      const nodemailer = await import('nodemailer');
      const transporter = process.env.SMTP_URL
        ? nodemailer.createTransport(process.env.SMTP_URL)
        : nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 587),
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASS,
            },
          });

      await transporter.sendMail({
        from: fromAddress,
        to: params.to,
        subject: email.subject,
        text: email.text,
      });

      return {
        status: 'sent',
        provider: 'smtp',
        subject: email.subject,
        sentAt,
      };
    } catch (err) {
      return {
        status: 'failed',
        provider: 'smtp',
        subject: email.subject,
        sentAt,
        error: err instanceof Error ? err.message : 'SMTP delivery failed',
      };
    }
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
