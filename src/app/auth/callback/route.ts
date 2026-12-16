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
}
