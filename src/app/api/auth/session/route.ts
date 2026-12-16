import { NextResponse } from 'next/server';
import {
  getSessionCookieOptions,
  getSessionUser,
  SESSION_COOKIE_NAME,
} from '@/lib/auth-server';

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({ user });
}

export async function DELETE(req: Request) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    ...getSessionCookieOptions(req),
    maxAge: 0,
  });
  return res;
}
