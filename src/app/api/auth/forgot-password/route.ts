import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAppOrigin } from '@/lib/auth-server';
import { sendPasswordResetEmail } from '@/lib/mailer';
import { issuePasswordResetToken } from '@/lib/password-reset-store';
import { serverDb } from '@/lib/supabase-server';
import { findUserByEmail, normalizeEmail } from '@/lib/user-store';

const forgotSchema = z.object({
  email: z
    .string()
    .transform((val) => val.trim().toLowerCase())
    .pipe(z.string().email('Enter a valid email address.')),
});

export async function POST(req: Request) {
  try {
    const parsed = forgotSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Enter a valid email address.' },
        { status: 400 }
      );
    }

    const email = normalizeEmail(parsed.data.email);
    const origin = getAppOrigin(req);
    const existing = findUserByEmail(email);

    if (existing) {
      if (existing.provider === 'google' && !existing.passwordHash) {
        return NextResponse.json(
          {
            error:
              'This account signs in through Google. Use "Continue with Google" to access BuildVista without a separate password.',
          },
          { status: 400 }
        );
      }

      const { rawToken, expiresAt } = issuePasswordResetToken(email);
      const resetUrl = `${origin}/reset-password?token=${encodeURIComponent(rawToken)}`;
      const delivery = await sendPasswordResetEmail({
        to: email,
        recipientName: existing.name,
        resetUrl,
      });

      if (delivery.status === 'failed') {
        return NextResponse.json(
          { error: delivery.error || 'Failed to send password reset email.' },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        provider: delivery.provider,
        expiresAt,
        message:
          delivery.provider === 'local-outbox'
            ? 'Password reset email generated and logged to the local outbox. Open the reset link below to choose a new password.'
            : 'A password reset link has been sent to your registered email address.',
        ...(delivery.provider === 'local-outbox' && process.env.NODE_ENV !== 'production'
          ? { devResetUrl: resetUrl }
          : {}),
      });
    }

    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      const db = await serverDb();
      const { error } = await db.auth.resetPasswordForEmail(email, {
        redirectTo: `${origin}/auth/callback?next=/reset-password&type=recovery`,
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({
        ok: true,
        provider: 'supabase',
        message: 'If this email is registered, a password reset link has been sent to your inbox.',
      });
    }

    return NextResponse.json(
      { error: 'No registered user account found for that email address.' },
      { status: 404 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to send password reset email.' },
      { status: 500 }
    );
  }
}
