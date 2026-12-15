import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSessionCookieOptions } from '@/lib/auth-server';

const STATE_COOKIE = 'bv_google_oauth_state';

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const configuredGoogle = Boolean(clientId && clientSecret);

  if (req.nextUrl.searchParams.get('check') === '1') {
    return NextResponse.json({ available: configuredGoogle });
  }

  if (!configuredGoogle || !clientId) {
    return NextResponse.json(
      {
        error:
          'Google Sign-In is not activated yet. Add NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY (with Google enabled in Supabase Auth) or GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET to .env.local.',
      },
      { status: 503 }
    );
  }

  const nextPath = req.nextUrl.searchParams.get('next') || '/projects';
  const safeNext = nextPath.startsWith('/') ? nextPath : '/projects';
  const state = crypto.randomBytes(24).toString('hex');
  const redirectUri = `${req.nextUrl.origin}/api/auth/google/callback`;

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('prompt', 'select_account');

  const res = NextResponse.redirect(authUrl);
  res.cookies.set(STATE_COOKIE, JSON.stringify({ state, next: safeNext }), {
    ...getSessionCookieOptions(req),
    maxAge: 600,
  });
  return res;
}
