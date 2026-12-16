import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
  validatePasswordStrength,
} from '@/lib/auth-server';
import { serverDb } from '@/lib/supabase-server';
import {
  createLocalUser,
  findUserByEmail,
  normalizeEmail,
  syncPasswordAccountFromAuth,
  verifyLocalUserCredentials,
} from '@/lib/user-store';

const normalizedEmailSchema = z
  .string()
  .transform((val) => val.trim().toLowerCase())
  .pipe(z.string().email('Enter a valid email address.'));

const requestSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('signup'),
    name: z.string().trim().min(1, 'Enter your name.').max(80),
    email: normalizedEmailSchema,
    password: z.string().min(8, 'Password must be at least 8 characters.'),
  }),
  z.object({
    mode: z.literal('signin'),
    email: normalizedEmailSchema,
    password: z.string().min(1, 'Enter your password.'),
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
    const email = normalizeEmail(input.email);

    if (input.mode === 'signup') {
      const strength = validatePasswordStrength(input.password);
      if (!strength.valid) {
        return NextResponse.json(
          { error: strength.error || 'Please choose a stronger password.' },
          { status: 400 }
        );
      }

      const existing = findUserByEmail(email);
      if (existing) {
        return NextResponse.json(
          { error: 'An account with this email already exists. Please sign in instead.' },
          { status: 409 }
        );
      }

      const created = createLocalUser({ name: input.name, email, password: input.password });

      // Best-effort sync to Supabase Auth if configured so both backends recognize the account
      if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        try {
          const db = await serverDb();
          await db.auth.signUp({
            email,
            password: input.password,
            options: { data: { name: input.name.trim() } },
          });
        } catch {
          // Local verified credential remains active cleanly if Supabase signup rate-limits or awaits SMTP
        }
      }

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

    // mode === 'signin'
    const localRecord = findUserByEmail(email);
    if (localRecord) {
      if (localRecord.provider === 'google' && !localRecord.passwordHash) {
        return NextResponse.json(
          {
            error:
              'This email is registered with Google Sign In. Click "Continue with Google" to access your account.',
          },
          { status: 400 }
        );
      }

      const verified = verifyLocalUserCredentials(email, input.password);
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

    // If no local record exists yet and Supabase is configured, authenticate against Supabase
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      try {
        const db = await serverDb();
        const { data, error } = await db.auth.signInWithPassword({
          email,
          password: input.password,
        });

        if (error || !data.user) {
          const rawMsg = error?.message || '';
          if (/email not confirmed/i.test(rawMsg)) {
            return NextResponse.json(
              {
                error:
                  'Please confirm your email address via the link sent to your inbox, or use Forgot Password to reset access.',
              },
              { status: 403 }
            );
          }
          return NextResponse.json(
            { error: 'Invalid email address or password.' },
            { status: 401 }
          );
        }

        const displayName =
          String(data.user.user_metadata?.name || data.user.user_metadata?.full_name || '').trim() ||
          email.split('@')[0] ||
          'Member';

        const synced = syncPasswordAccountFromAuth({
          id: data.user.id,
          name: displayName,
          email,
          password: input.password,
        });

        const user = {
          id: synced.id,
          name: synced.name,
          email: synced.email,
          role: 'buyer' as const,
        };
        const token = signSessionToken(user);
        const res = NextResponse.json({ user });
        res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req));
        return res;
      } catch {
        return NextResponse.json(
          { error: 'Authentication service is temporarily unavailable.' },
          { status: 503 }
        );
      }
    }

    return NextResponse.json({ error: 'Invalid email address or password.' }, { status: 401 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to process account request.' },
      { status: 400 }
    );
  }
}
