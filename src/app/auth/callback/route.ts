import { NextRequest, NextResponse } from 'next/server';
import {
  getAppOrigin,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '@/lib/auth-server';
import { serverDb } from '@/lib/supabase-server';
import { upsertGoogleUser } from '@/lib/user-store';

export async function GET(req: NextRequest) {
  const origin = getAppOrigin(req);
  const urlError =
    req.nextUrl.searchParams.get('error_description') || req.nextUrl.searchParams.get('error');

  if (urlError) {
    const target = new URL('/', origin);
    target.searchParams.set('auth_error', urlError);
    return NextResponse.redirect(target);
  }

  const code = req.nextUrl.searchParams.get('code');
  const type = req.nextUrl.searchParams.get('type');
  const next = req.nextUrl.searchParams.get('next');

  if (!code) {
    const target = new URL('/', origin);
    target.searchParams.set(
      'auth_error',
      'Authentication callback did not include a verification code.'
    );
    return NextResponse.redirect(target);
  }

  try {
    const db = await serverDb();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (error) {
      const target = new URL('/', origin);
      target.searchParams.set('auth_error', error.message || 'Authentication verification failed.');
      return NextResponse.redirect(target);
    }

    if (type === 'recovery' || next === '/reset-password') {
      return NextResponse.redirect(new URL('/reset-password', origin));
    }

    const {
      data: { user },
    } = await db.auth.getUser();

    let safeNext = '/';
    if (next && next.startsWith('/') && !next.startsWith('//')) {
      safeNext = next;
    }

    const res = NextResponse.redirect(new URL(safeNext, origin));

    // Synchronize verified Supabase user into BuildVista signed session cookie cleanly
    if (user?.email) {
      const provider = String(user.app_metadata?.provider || '');
      const isGoogle =
        provider === 'google' ||
        Boolean(user.identities?.some((identity) => identity.provider === 'google'));

      const displayName =
        String(user.user_metadata?.full_name || user.user_metadata?.name || '').trim() ||
        user.email.split('@')[0] ||
        'Member';

      if (isGoogle) {
        const stored = upsertGoogleUser({
          email: user.email,
          name: displayName,
          googleSub: String(
            user.user_metadata?.provider_id || user.user_metadata?.sub || user.id
          ),
          emailVerified: Boolean(
            user.email_confirmed_at || user.user_metadata?.email_verified !== false
          ),
        });
        const token = signSessionToken({
          id: stored.id,
          name: stored.name,
          email: stored.email,
          role: 'buyer',
        });
        res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req));
      }
    }

    return res;
  } catch (err) {
    const target = new URL('/', origin);
    target.searchParams.set(
      'auth_error',
      err instanceof Error ? err.message : 'Unable to finish Google Sign In. Please try again.'
    );
    return NextResponse.redirect(target);
  }
  import { createServerClient } from '@supabase/ssr';
  import type { EmailOtpType } from '@supabase/supabase-js';
  import { NextRequest, NextResponse } from 'next/server';

  const VALID_OTP_TYPES = new Set<EmailOtpType>([
    'signup',
    'invite',
    'magiclink',
    'recovery',
    'email_change',
    'email',
  ]);

  function getPublicOrigin(req: NextRequest): string {
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    const proto = req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '') || 'http';
    if (host && !host.startsWith('0.0.0.0')) {
      return `${proto}://${host}`;
    }
    return req.nextUrl.origin.replace('0.0.0.0', 'localhost');
  }

  function safeNextUrl(req: NextRequest, origin: string, next: string | null): URL | null {
    if (!next) return null;
    try {
      const destination = new URL(next, origin);
      if (destination.origin === origin) {
        return destination;
      }
    } catch {
      return null;
    }
    return null;
  }

  export async function GET(req: NextRequest) {
    const origin = getPublicOrigin(req);
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.redirect(new URL('/auth?error=not_configured', origin));
    }

    const urlError = req.nextUrl.searchParams.get('error');
    const urlErrorDescription = req.nextUrl.searchParams.get('error_description');
    if (urlError) {
      const errDest = new URL('/auth', origin);
      errDest.searchParams.set('error', urlError);
      if (urlErrorDescription) {
        errDest.searchParams.set('error_description', urlErrorDescription);
      }
      return NextResponse.redirect(errDest);
    }

    const code = req.nextUrl.searchParams.get('code');
    const tokenHash = req.nextUrl.searchParams.get('token_hash');
    const rawType = req.nextUrl.searchParams.get('type');
    const next = req.nextUrl.searchParams.get('next');

    const pendingCookies: Array<{
      name: string;
      value: string;
      options?: Parameters<NextResponse['cookies']['set']>[2];
    }> = [];

    const db = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (items) => {
          items.forEach((item) => pendingCookies.push(item));
        },
      },
    });

    function redirectWithCookies(destination: URL) {
      const res = NextResponse.redirect(destination);
      pendingCookies.forEach(({ name, value, options }) => {
        res.cookies.set(name, value, options);
      });
      return res;
    }

    let verified = false;
    let failureMessage = '';

    if (code) {
      const { error } = await db.auth.exchangeCodeForSession(code);
      if (!error) {
        verified = true;
      } else {
        failureMessage = error.message;
      }
    } else if (tokenHash && rawType && VALID_OTP_TYPES.has(rawType as EmailOtpType)) {
      const { error } = await db.auth.verifyOtp({
        token_hash: tokenHash,
        type: rawType as EmailOtpType,
      });
      if (!error) {
        verified = true;
      } else {
        failureMessage = error.message;
      }
    }

    if (verified) {
      if (rawType === 'recovery') {
        const recoveryUrl = new URL('/auth', origin);
        recoveryUrl.searchParams.set('mode', 'password');
        recoveryUrl.searchParams.set('verified', '1');
        return redirectWithCookies(recoveryUrl);
      }

      const nextDestination = safeNextUrl(req, origin, next);
      if (nextDestination) {
        return redirectWithCookies(nextDestination);
      }

      const verifiedUrl = new URL('/auth', origin);
      verifiedUrl.searchParams.set('verified', '1');
      return redirectWithCookies(verifiedUrl);
    }

    const errUrl = new URL('/auth', origin);
    errUrl.searchParams.set('error', 'verification');
    if (failureMessage) {
      errUrl.searchParams.set('error_description', failureMessage);
    }
    return NextResponse.redirect(errUrl);
  }
