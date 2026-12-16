import { NextRequest, NextResponse } from 'next/server';
import {
  getAppOrigin,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '@/lib/auth-server';
import { upsertGoogleUser } from '@/lib/user-store';

const STATE_COOKIE = 'bv_google_oauth_state';

function errorRedirect(origin: string, message: string) {
  const url = new URL('/', origin);
  url.searchParams.set('auth_error', message);
  return NextResponse.redirect(url);
}

export async function GET(req: NextRequest) {
  const origin = getAppOrigin(req);
  const oauthError =
    req.nextUrl.searchParams.get('error_description') || req.nextUrl.searchParams.get('error');
  if (oauthError) {
    return errorRedirect(origin, `Google Sign In cancelled or failed: ${oauthError}`);
  }

  const code = req.nextUrl.searchParams.get('code');
  const stateParam = req.nextUrl.searchParams.get('state');
  const cookieRaw = req.cookies.get(STATE_COOKIE)?.value;

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!code || !stateParam || !cookieRaw || !clientId || !clientSecret) {
    return errorRedirect(origin, 'Google authentication session was missing or expired. Please try again.');
  }

  let parsedState: { state?: string; next?: string } = {};
  try {
    parsedState = JSON.parse(cookieRaw);
  } catch {
    return errorRedirect(origin, 'Invalid Google OAuth state cookie. Please try signing in again.');
  }

  if (!parsedState.state || parsedState.state !== stateParam) {
    return errorRedirect(origin, 'Google OAuth security verification failed. Please retry.');
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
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
      return errorRedirect(origin, 'Could not exchange Google authorization code for a token.');
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return errorRedirect(origin, 'Google did not return an access token.');
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!profileRes.ok) {
      return errorRedirect(origin, 'Unable to read your Google profile information.');
    }

    const profile = (await profileRes.json()) as {
      id?: string;
      email?: string;
      name?: string;
      verified_email?: boolean;
    };

    if (!profile.email) {
      return errorRedirect(origin, 'Google account did not supply an email address.');
    }

    const isEmailVerified = profile.verified_email !== false;
    if (!isEmailVerified) {
      return errorRedirect(
        origin,
        'Your Google email address is unverified. Please verify it in Google before signing in.'
      );
    }

    const stored = upsertGoogleUser({
      email: profile.email,
      name: profile.name || profile.email.split('@')[0] || 'User',
      googleSub: profile.id,
      emailVerified: isEmailVerified,
    });

    const token = signSessionToken({
      id: stored.id,
      name: stored.name,
      email: stored.email,
      role: 'buyer',
    });

    const destinationPath =
      parsedState.next && parsedState.next.startsWith('/') ? parsedState.next : '/';
    const res = NextResponse.redirect(new URL(destinationPath, origin));
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req));
    res.cookies.set(STATE_COOKIE, '', { ...getSessionCookieOptions(req), maxAge: 0 });
    return res;
  } catch (err) {
    return errorRedirect(
      origin,
      err instanceof Error ? err.message : 'Unable to complete Google Sign In. Please try again.'
    );
  }
}
