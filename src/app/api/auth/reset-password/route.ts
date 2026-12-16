import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  validatePasswordStrength,
} from '@/lib/auth-server';
import {
  consumePasswordResetToken,
  inspectPasswordResetToken,
} from '@/lib/password-reset-store';
import { serverDb } from '@/lib/supabase-server';
import {
  syncPasswordAccountFromAuth,
  updateLocalUserPassword,
} from '@/lib/user-store';

const resetSchema = z.object({
  token: z.string().optional().default(''),
  supabaseRecovery: z.boolean().optional().default(false),
  newPassword: z.string().min(1, 'Enter your new password.'),
  confirmPassword: z.string().min(1, 'Confirm your new password.'),
});

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token') ?? '';
  const result = inspectPasswordResetToken(token);
  if (!result.valid || !result.email) {
    const message =
      result.reason === 'expired'
        ? 'This password reset link has expired. Request a new reset link below.'
        : result.reason === 'used'
          ? 'This password reset link has already been used. Request a new reset link if needed.'
          : 'This password reset link is invalid or incomplete.';
    return NextResponse.json({ valid: false, reason: result.reason, error: message }, { status: 400 });
  }

  return NextResponse.json({
    valid: true,
    maskedEmail: maskEmail(result.email),
  });
}

export async function POST(req: Request) {
  try {
    const parsed = resetSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Enter valid reset details.' },
        { status: 400 }
      );
    }

    const { token, supabaseRecovery, newPassword, confirmPassword } = parsed.data;

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: 'New password and confirm password do not match.' },
        { status: 400 }
      );
    }

    const strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return NextResponse.json(
        { error: strength.error || 'Password does not meet security requirements.' },
        { status: 400 }
      );
    }

    if (token.trim()) {
      const check = inspectPasswordResetToken(token);
      if (!check.valid || !check.email) {
        const message =
          check.reason === 'expired'
            ? 'This password reset link has expired. Request a new reset link to continue.'
            : check.reason === 'used'
              ? 'This password reset link has already been used.'
              : 'This password reset link is invalid.';
        return NextResponse.json({ error: message }, { status: 400 });
      }

      const updated = updateLocalUserPassword(check.email, newPassword);
      if (!updated) {
        return NextResponse.json({ error: 'User account no longer exists.' }, { status: 404 });
      }

      consumePasswordResetToken(token);

      const res = NextResponse.json({
        ok: true,
        message: 'Your password has been reset successfully. You can now sign in using your new password.',
      });
      res.cookies.set(SESSION_COOKIE_NAME, '', { ...getSessionCookieOptions(req), maxAge: 0 });
      return res;
    }

    if (supabaseRecovery) {
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        return NextResponse.json(
          { error: 'Recovery session verification is unavailable.' },
          { status: 400 }
        );
      }
      const db = await serverDb();
      const {
        data: { user },
      } = await db.auth.getUser();

      if (!user?.email) {
        return NextResponse.json(
          { error: 'Your recovery link is invalid or expired. Please request a new reset link.' },
          { status: 401 }
        );
      }

      const { error } = await db.auth.updateUser({ password: newPassword });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      const displayName =
        String(user.user_metadata?.name || user.user_metadata?.full_name || '').trim() ||
        user.email.split('@')[0] ||
        'Member';

      syncPasswordAccountFromAuth({
        id: user.id,
        name: displayName,
        email: user.email,
        password: newPassword,
      });

      await db.auth.signOut().catch(() => {});
      const res = NextResponse.json({
        ok: true,
        message: 'Your password has been reset successfully. You can now sign in using your new password.',
      });
      res.cookies.set(SESSION_COOKIE_NAME, '', { ...getSessionCookieOptions(req), maxAge: 0 });
      return res;
    }

    return NextResponse.json(
      { error: 'Password reset token is missing or invalid.' },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to reset password.' },
      { status: 400 }
    );
  }
}
