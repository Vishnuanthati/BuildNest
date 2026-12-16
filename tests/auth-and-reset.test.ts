import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as googleCallbackGET } from '../src/app/api/auth/google/callback/route';
import { POST as forgotPasswordPOST } from '../src/app/api/auth/forgot-password/route';
import { GET as resetPasswordGET, POST as resetPasswordPOST } from '../src/app/api/auth/reset-password/route';
import { POST as roleSignInPOST } from '../src/app/api/auth/signin/route';
import { POST as userAuthPOST } from '../src/app/api/auth/user/route';
import {
  getAppOrigin,
  hashPassword,
  validatePasswordStrength,
} from '../src/lib/auth-server';
import {
  consumePasswordResetToken,
  inspectPasswordResetToken,
  issuePasswordResetToken,
} from '../src/lib/password-reset-store';
import { createLocalUser, findUserByEmail, upsertGoogleUser } from '../src/lib/user-store';

const DATA_ROOT = path.join(process.cwd(), '.data');
const TEST_EMAILS: string[] = [];

function trackEmail(email: string) {
  const normalized = email.trim().toLowerCase();
  TEST_EMAILS.push(normalized);
  return normalized;
}

function cleanTestArtifacts() {
  const usersFile = path.join(DATA_ROOT, 'users.json');
  if (fs.existsSync(usersFile)) {
    const users = JSON.parse(fs.readFileSync(usersFile, 'utf8')) as Array<{ email: string }>;
    const filtered = users.filter((u) => !TEST_EMAILS.includes(u.email.toLowerCase()));
    fs.writeFileSync(usersFile, JSON.stringify(filtered, null, 2));
  }

  const resetsFile = path.join(DATA_ROOT, 'password-resets.json');
  if (fs.existsSync(resetsFile)) {
    const resets = JSON.parse(fs.readFileSync(resetsFile, 'utf8')) as Array<{ email: string }>;
    const filtered = resets.filter((r) => !TEST_EMAILS.includes(r.email.toLowerCase()));
    fs.writeFileSync(resetsFile, JSON.stringify(filtered, null, 2));
  }

  const sellersFile = path.join(DATA_ROOT, 'seller-registrations.json');
  if (fs.existsSync(sellersFile)) {
    const sellers = JSON.parse(fs.readFileSync(sellersFile, 'utf8')) as Array<{ email: string }>;
    const filtered = sellers.filter((s) => !TEST_EMAILS.includes(s.email.toLowerCase()));
    fs.writeFileSync(sellersFile, JSON.stringify(filtered, null, 2));
  }

  TEST_EMAILS.length = 0;
}

afterEach(() => {
  cleanTestArtifacts();
  delete process.env.NEXT_PUBLIC_SITE_URL;
});

describe('Authentication, Password Reset & OAuth Security', () => {
  it('handles user registration, case/whitespace email normalization, and valid/invalid credentials', async () => {
    const email = trackEmail(`auth-test-${Date.now()}@example.com`);

    // Signup
    const signupReq = new Request('http://localhost:3000/api/auth/user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'signup',
        name: 'Ananya Rao',
        email: `  ${email.toUpperCase()}  `,
        password: 'BuildVista@2026',
      }),
    });
    const signupRes = await userAuthPOST(signupReq);
    expect(signupRes.status).toBe(200);
    const signupData = await signupRes.json();
    expect(signupData.user.email).toBe(email);

    // Valid signin with extra spaces + mixed case
    const goodSignin = await userAuthPOST(
      new Request('http://localhost:3000/api/auth/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'signin',
          email: `  ${email.toUpperCase()} `,
          password: 'BuildVista@2026',
        }),
      })
    );
    expect(goodSignin.status).toBe(200);
    expect((await goodSignin.json()).user.name).toBe('Ananya Rao');

    // Wrong password strictly rejected
    const badSignin = await userAuthPOST(
      new Request('http://localhost:3000/api/auth/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'signin',
          email,
          password: 'WrongPassword1',
        }),
      })
    );
    expect(badSignin.status).toBe(401);

    // Removed Set Up Password mode rejected cleanly
    const removedModeRes = await userAuthPOST(
      new Request('http://localhost:3000/api/auth/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'password', password: 'AnotherPassword1!' }),
      })
    );
    expect(removedModeRes.status).toBe(400);
  });

  it('prevents duplicate Google users, unsafe unverified links, and Google sub hijacking', async () => {
    const email = trackEmail(`google-user-${Date.now()}@gmail.com`);

    expect(() =>
      upsertGoogleUser({
        email,
        name: 'Unverified',
        googleSub: 'sub-1',
        emailVerified: false,
      })
    ).toThrow(/not verified/i);

    const first = upsertGoogleUser({
      email,
      name: 'Kiran Google',
      googleSub: 'google-sub-abc',
      emailVerified: true,
    });
    const second = upsertGoogleUser({
      email: `  ${email.toUpperCase()} `,
      name: 'Kiran Google',
      googleSub: 'google-sub-abc',
      emailVerified: true,
    });
    expect(second.id).toBe(first.id);

    // Mismatched sub cannot take over existing Google identity
    expect(() =>
      upsertGoogleUser({
        email,
        name: 'Attacker',
        googleSub: 'different-sub-999',
        emailVerified: true,
      })
    ).toThrow(/mismatch/i);

    // OAuth error redirects cleanly to Home Page with meaningful auth_error
    const callbackErrRes = await googleCallbackGET(
      new NextRequest('http://localhost:3000/api/auth/google/callback?error=access_denied')
    );
    expect(callbackErrRes.status).toBe(307);
    const location = new URL(callbackErrRes.headers.get('location')!);
    expect(location.pathname).toBe('/');
    expect(location.searchParams.get('auth_error')).toContain('access_denied');
  });

  it('completes Forgot Password -> Reset Token -> Update Password -> Reject Old Password -> Login New Password', async () => {
    const email = trackEmail(`reset-flow-${Date.now()}@example.com`);
    createLocalUser({ name: 'Reset Tester', email, password: 'OldPassword@1' });

    process.env.NEXT_PUBLIC_SITE_URL = 'https://buildvista.example.in';
    const prodReq = new Request('http://127.0.0.1:3000/api/auth/forgot-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        host: 'buildvista.example.in',
      },
      body: JSON.stringify({ email: `  ${email.toUpperCase()} ` }),
    });
    const forgotRes = await forgotPasswordPOST(prodReq);
    expect(forgotRes.status).toBe(200);
    const forgotJson = await forgotRes.json();
    expect(forgotJson.ok).toBe(true);

    // Verify reset email in outbox uses production base URL (not localhost!)
    const outboxFile = path.join(DATA_ROOT, 'email-outbox.json');
    const outbox = JSON.parse(fs.readFileSync(outboxFile, 'utf8')) as Array<{
      to: string;
      resetUrl?: string;
    }>;
    const latest = outbox.find((m) => m.to === email);
    expect(latest?.resetUrl).toContain('https://buildvista.example.in/reset-password?token=');
    expect(latest?.resetUrl).not.toContain('localhost');

    const token = new URL(latest!.resetUrl!).searchParams.get('token')!;

    // Inspect token returns valid
    const inspectRes = await resetPasswordGET(
      new NextRequest(`https://buildvista.example.in/api/auth/reset-password?token=${token}`)
    );
    expect(inspectRes.status).toBe(200);
    expect((await inspectRes.json()).valid).toBe(true);

    // Mismatch or weak passwords rejected
    const weakRes = await resetPasswordPOST(
      new Request('https://buildvista.example.in/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: 'weak', confirmPassword: 'weak' }),
      })
    );
    expect(weakRes.status).toBe(400);

    const mismatchRes = await resetPasswordPOST(
      new Request('https://buildvista.example.in/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          newPassword: 'NewPassword@2',
          confirmPassword: 'Different@2',
        }),
      })
    );
    expect(mismatchRes.status).toBe(400);

    // Valid password reset succeeds with required message
    const resetRes = await resetPasswordPOST(
      new Request('https://buildvista.example.in/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          newPassword: 'NewPassword@2',
          confirmPassword: 'NewPassword@2',
        }),
      })
    );
    expect(resetRes.status).toBe(200);
    expect((await resetRes.json()).message).toBe(
      'Your password has been reset successfully. You can now sign in using your new password.'
    );

    // Token cannot be reused
    const reuseRes = await resetPasswordPOST(
      new Request('https://buildvista.example.in/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          newPassword: 'NewPassword@3',
          confirmPassword: 'NewPassword@3',
        }),
      })
    );
    expect(reuseRes.status).toBe(400);

    // Expired token rejected accurately
    const expired = issuePasswordResetToken(email, -1000);
    expect(inspectPasswordResetToken(expired.rawToken)).toEqual({
      valid: false,
      reason: 'expired',
    });
    expect(consumePasswordResetToken(expired.rawToken).valid).toBe(false);

    // Previous password fails & updated password succeeds
    const oldLogin = await userAuthPOST(
      new Request('http://localhost:3000/api/auth/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'signin', email, password: 'OldPassword@1' }),
      })
    );
    expect(oldLogin.status).toBe(401);

    const newLogin = await userAuthPOST(
      new Request('http://localhost:3000/api/auth/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'signin', email, password: 'NewPassword@2' }),
      })
    );
    expect(newLogin.status).toBe(200);
    expect(findUserByEmail(email)).toBeTruthy();
  });

  it('preserves pending/approved seller login checks & validates origins and password strength', async () => {
    const sellersFile = path.join(DATA_ROOT, 'seller-registrations.json');
    fs.mkdirSync(DATA_ROOT, { recursive: true });
    const existing = fs.existsSync(sellersFile)
      ? JSON.parse(fs.readFileSync(sellersFile, 'utf8'))
      : [];

    const pendingEmail = trackEmail(`pending-seller-${Date.now()}@example.com`);
    const approvedEmail = trackEmail(`approved-seller-${Date.now()}@example.com`);

    const makeDummyDoc = (key: string) => ({
      key,
      label: key,
      originalName: 'doc.pdf',
      storedFilename: 'doc.pdf',
      mimeType: 'application/pdf',
      size: 100,
    });

    const sellerPassword = hashPassword('SellerPass@123');
    existing.push(
      {
        id: 'seller-pending-test',
        name: 'Pending Seller',
        phone: '9999999991',
        email: pendingEmail,
        passwordHash: sellerPassword,
        location: 'Kokapet',
        documents: {
          aadhaar: makeDummyDoc('aadhaar'),
          pan: makeDummyDoc('pan'),
          buildingPermit: makeDummyDoc('buildingPermit'),
          encumbrance: makeDummyDoc('encumbrance'),
        },
        status: 'Pending',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'seller-approved-test',
        name: 'Approved Seller',
        phone: '9999999992',
        email: approvedEmail,
        passwordHash: sellerPassword,
        location: 'Gachibowli',
        documents: {
          aadhaar: makeDummyDoc('aadhaar'),
          pan: makeDummyDoc('pan'),
          buildingPermit: makeDummyDoc('buildingPermit'),
          encumbrance: makeDummyDoc('encumbrance'),
        },
        status: 'Accepted',
        createdAt: new Date().toISOString(),
      }
    );
    fs.writeFileSync(sellersFile, JSON.stringify(existing, null, 2));

    const pendingRes = await roleSignInPOST(
      new Request('http://localhost:3000/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'seller',
          email: `  ${pendingEmail.toUpperCase()} `,
          password: 'SellerPass@123',
        }),
      })
    );
    expect(pendingRes.status).toBe(403);

    const approvedRes = await roleSignInPOST(
      new Request('http://localhost:3000/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'seller',
          email: `  ${approvedEmail.toUpperCase()} `,
          password: 'SellerPass@123',
        }),
      })
    );
    expect(approvedRes.status).toBe(200);
    expect((await approvedRes.json()).user.role).toBe('seller');

    expect(validatePasswordStrength('short1A').valid).toBe(false);
    expect(validatePasswordStrength('alllowercase1').valid).toBe(false);
    expect(validatePasswordStrength('ValidPass1').valid).toBe(true);

    const reqWithHost = new Request('http://internal:3000/api/test', {
      headers: { 'x-forwarded-host': 'buildvista.in', 'x-forwarded-proto': 'https' },
    });
    expect(getAppOrigin(reqWithHost)).toBe('https://buildvista.in');
  });
});
