import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyAdminCredentials,
  verifyPassword,
} from '@/lib/auth-server';
import { findSellerByEmail } from '@/lib/seller-store';

const signInSchema = z.object({
  role: z.enum(['seller', 'admin']),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

function buildCookieResponse(
  req: Request,
  body: Record<string, unknown>,
  token: string
) {
  const isHttps =
    req.url.startsWith('https://') ||
    req.headers.get('x-forwarded-proto') === 'https';
  const res = NextResponse.json(body);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export async function POST(req: Request) {
  try {
    const parsed = signInSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Enter valid Sign In credentials.' },
        { status: 400 }
      );
    }

    const { role, email, password } = parsed.data;

    if (role === 'admin') {
      const check = verifyAdminCredentials(email, password);
      if (!check.valid) {
        return NextResponse.json(
          { error: 'Invalid administrator email or password.' },
          { status: 401 }
        );
      }

      const user = {
        id: 'admin-buildvista',
        name: check.adminName,
        email: check.adminEmail,
        role: 'admin' as const,
      };
      const token = signSessionToken(user);
      return buildCookieResponse(req, { user, redirectTo: '/admin' }, token);
    }

    // Seller Sign In
    const seller = findSellerByEmail(email);
    if (!seller || !verifyPassword(password, seller.passwordHash)) {
      return NextResponse.json(
        { error: 'Invalid seller email or password.' },
        { status: 401 }
      );
    }

    if (seller.status === 'Pending') {
      return NextResponse.json(
        {
          error:
            'Your registration request is currently Pending admin approval. You cannot sign in until an administrator reviews and accepts your account.',
        },
        { status: 403 }
      );
    }

    if (seller.status === 'Declined') {
      return NextResponse.json(
        {
          error:
            'Your seller registration request was declined. Sign in access remains inactive.',
        },
        { status: 403 }
      );
    }

    const user = {
      id: seller.id,
      name: seller.name,
      email: seller.email,
      role: 'seller' as const,
    };
    const token = signSessionToken(user);
    return buildCookieResponse(req, { user, redirectTo: '/sell' }, token);
  } catch {
    return NextResponse.json({ error: 'Unable to sign in. Please try again.' }, { status: 400 });
  }
}
