import { NextRequest, NextResponse } from 'next/server';
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '@/lib/auth-server';
import { upsertGoogleUser } from '@/lib/user-store';

const STATE_COOKIE = 'bv_google_oauth_state';

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const stateParam = req.nextUrl.searchParams.get('state');
  const cookieRaw = req.cookies.get(STATE_COOKIE)?.value;

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!code || !stateParam || !cookieRaw || !clientId || !clientSecret) {
    return NextResponse.redirect(new URL('/auth?error=google_oauth', req.url));
  }

  let parsedState: { state?: string; next?: string } = {};
  try {
    parsedState = JSON.parse(cookieRaw);
  } catch {
    return NextResponse.redirect(new URL('/auth?error=google_oauth', req.url));
  }

  if (!parsedState.state || parsedState.state !== stateParam) {
    return NextResponse.redirect(new URL('/auth?error=google_oauth', req.url));
  }

  try {
    const redirectUri = `${req.nextUrl.origin}/api/auth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL('/auth?error=google_token', req.url));
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(new URL('/auth?error=google_token', req.url));
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!profileRes.ok) {
      return NextResponse.redirect(new URL('/auth?error=google_profile', req.url));
    }

    const profile = (await profileRes.json()) as { email?: string; name?: string };
    if (!profile.email) {
      return NextResponse.redirect(new URL('/auth?error=google_email', req.url));
    }

    const stored = upsertGoogleUser({
      email: profile.email,
      name: profile.name || profile.email.split('@')[0] || 'User',
    });

    const token = signSessionToken({
      id: stored.id,
      name: stored.name,
      email: stored.email,
      role: 'buyer',
    });

    const destination =
      parsedState.next && parsedState.next.startsWith('/') ? parsedState.next : '/projects';
    const res = NextResponse.redirect(new URL(destination, req.url));
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req));
    res.cookies.set(STATE_COOKIE, '', { ...getSessionCookieOptions(req), maxAge: 0 });
    return res;
  } catch {
    return NextResponse.redirect(new URL('/auth?error=google_oauth', req.url));
  }
}
