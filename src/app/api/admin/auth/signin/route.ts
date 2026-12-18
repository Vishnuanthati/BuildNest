import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '@/lib/auth-server';
import { authenticateAdminAccount, getPlatformSettings } from '@/lib/admin-store';

const adminSignInSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your administrator email or username.'),
  password: z.string().min(1, 'Enter your password.'),
  totpCode: z.string().trim().optional(),
  rememberMe: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const parsed = adminSignInSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Enter valid administrator credentials.' },
        { status: 400 }
      );
    }

    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const ua = req.headers.get('user-agent') || 'Browser';

    const auth = authenticateAdminAccount({
      identifier: parsed.data.identifier,
      password: parsed.data.password,
      totpCode: parsed.data.totpCode,
      ipAddress: ip,
      userAgent: ua,
    });

    if (!auth.ok) {
      return NextResponse.json(
        {
          error: auth.error,
          requiresTwoFactor: Boolean(auth.requiresTwoFactor),
        },
        { status: auth.status }
      );
    }

    const settings = getPlatformSettings();
    const rememberTtl = 60 * 60 * 24 * 14; // 14 days
    const standardTtl = Math.max(1800, (settings.security.sessionInactivityTimeoutMinutes || 60) * 60 * 4);
    const ttl = parsed.data.rememberMe ? rememberTtl : standardTtl;

    const sessionPayload = {
      id: auth.account.id,
      name: auth.account.fullName,
      email: auth.account.email,
      role: 'admin' as const,
      adminRole: auth.account.adminRole,
      rememberMe: Boolean(parsed.data.rememberMe),
    };

    const token = signSessionToken(sessionPayload, ttl);
    const res = NextResponse.json({
      ok: true,
      admin: auth.account,
      user: sessionPayload,
      redirectTo: '/admin',
    });

    const cookieOpts = getSessionCookieOptions(req);
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      ...cookieOpts,
      ...(parsed.data.rememberMe ? { maxAge: rememberTtl } : { maxAge: standardTtl }),
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: 'Unable to complete administrator authentication.' },
      { status: 400 }
    );
  }
}
