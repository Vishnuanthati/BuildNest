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
