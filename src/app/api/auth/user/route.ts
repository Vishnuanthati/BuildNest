import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getSessionCookieOptions,
  getSessionUser,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '@/lib/auth-server';
import {
  createLocalUser,
  findUserByEmail,
  updateLocalUserPassword,
  verifyLocalUserCredentials,
} from '@/lib/user-store';

const requestSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('signup'),
    name: z.string().trim().min(1, 'Enter your name.').max(80),
    email: z.string().trim().email('Enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
  }),
  z.object({
    mode: z.literal('signin'),
    email: z.string().trim().email('Enter a valid email address.'),
    password: z.string().min(1, 'Enter your password.'),
  }),
  z.object({
    mode: z.literal('password'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
  }),
  z.object({
    mode: z.literal('recovery'),
    email: z.string().trim().email('Enter a valid email address.'),
  }),
]);

export async function POST(req: Request) {
  try {
    const parsed = requestSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Enter valid account details.' },
        { status: 400 }
      );
    }

    const input = parsed.data;

    if (input.mode === 'signup') {
      const existing = findUserByEmail(input.email);
      if (existing) {
        return NextResponse.json(
          { error: 'An account with this email already exists. Please sign in instead.' },
          { status: 409 }
        );
      }
      const created = createLocalUser(input);
      const user = {
        id: created.id,
        name: created.name,
        email: created.email,
        role: 'buyer' as const,
      };
      const token = signSessionToken(user);
      const res = NextResponse.json({ user });
      res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req));
      return res;
    }

    if (input.mode === 'signin') {
      const verified = verifyLocalUserCredentials(input.email, input.password);
      if (!verified) {
        return NextResponse.json(
          { error: 'Invalid email address or password.' },
          { status: 401 }
        );
      }
      const user = {
        id: verified.id,
        name: verified.name,
        email: verified.email,
        role: 'buyer' as const,
      };
      const token = signSessionToken(user);
      const res = NextResponse.json({ user });
      res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req));
      return res;
    }

    if (input.mode === 'password') {
      const session = await getSessionUser();
      if (!session || session.role !== 'buyer') {
        return NextResponse.json(
          { error: 'Sign in as a User first before setting a new password.' },
          { status: 401 }
        );
      }
      const updated = updateLocalUserPassword(session.email, input.password);
      if (!updated) {
        return NextResponse.json({ error: 'Local user account not found.' }, { status: 404 });
      }
      return NextResponse.json({ ok: true });
    }

    // recovery
    const exists = findUserByEmail(input.email);
    if (!exists) {
      return NextResponse.json(
        { error: 'No local account found for that email address.' },
        { status: 404 }
      );
    }
    return NextResponse.json({
      ok: true,
      message:
        'Password recovery links require configured SMTP/Supabase. Sign in and choose "Set new password", or create a new local account.',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to process account request.' },
      { status: 400 }
    );
  }
}
