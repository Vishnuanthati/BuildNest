import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockExchangeCodeForSession = vi.fn();
const mockVerifyOtp = vi.fn();
const mockGenerateLink = vi.fn();
const mockListUsers = vi.fn();

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn((_url: string, _key: string, opts: { cookies: { setAll: (items: Array<{ name: string; value: string; options?: Record<string, unknown> }>) => void } }) => ({
    auth: {
      exchangeCodeForSession: async (code: string) => {
        const res = await mockExchangeCodeForSession(code);
        if (!res.error) {
          opts.cookies.setAll([{ name: 'sb-auth-token', value: 'session-jwt', options: { path: '/' } }]);
        }
        return res;
      },
      verifyOtp: async (params: { token_hash: string; type: string }) => {
        const res = await mockVerifyOtp(params);
        if (!res.error) {
          opts.cookies.setAll([{ name: 'sb-auth-token', value: 'otp-session-jwt', options: { path: '/' } }]);
        }
        return res;
      },
    },
  })),
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    auth: {
      admin: {
        generateLink: mockGenerateLink,
        listUsers: mockListUsers,
      },
    },
  })),
}));

describe('Auth mailer, callback, and user route', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.RESEND_API_KEY;
    delete process.env.SMTP_URL;
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.unstubAllGlobals();
  });

  it('detects custom mailer configuration and sends confirmation/reset emails via Resend', async () => {
    const {
      isCustomMailerConfigured,
      sendAuthConfirmationEmail,
      sendPasswordResetEmail,
    } = await import('../src/lib/mailer');

    expect(isCustomMailerConfigured()).toBe(false);

    process.env.RESEND_API_KEY = 're_test_123';
    expect(isCustomMailerConfigured()).toBe(true);

    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, text: async () => '' });
    vi.stubGlobal('fetch', fetchMock);

    const confirmRes = await sendAuthConfirmationEmail({
      to: 'buyer@buildvista.in',
      name: 'Aarav',
      confirmUrl: 'https://buildvista.in/auth/callback?token_hash=abc&type=signup',
    });
    expect(confirmRes.status).toBe('sent');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const confirmBody = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(confirmBody.to).toEqual(['buyer@buildvista.in']);
    expect(confirmBody.text).toContain('token_hash=abc&type=signup');

    const resetRes = await sendPasswordResetEmail({
      to: 'buyer@buildvista.in',
      resetUrl: 'https://buildvista.in/auth/callback?token_hash=xyz&type=recovery',
    });
    expect(resetRes.status).toBe('sent');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const resetBody = JSON.parse(fetchMock.mock.calls[1][1].body as string);
    expect(resetBody.text).toContain('token_hash=xyz&type=recovery');
  });

  it('handles PKCE code exchange and sets session cookies on redirect', async () => {
    mockExchangeCodeForSession.mockResolvedValue({ error: null });
    const { GET } = await import('../src/app/auth/callback/route');

    const req = new NextRequest('http://localhost:3000/auth/callback?code=pkce-code-123');
    const res = await GET(req);

    expect(mockExchangeCodeForSession).toHaveBeenCalledWith('pkce-code-123');
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost:3000/auth?verified=1');
    expect(res.cookies.get('sb-auth-token')?.value).toBe('session-jwt');
  });

  it('handles recovery token_hash and redirects directly to password reset mode', async () => {
    mockVerifyOtp.mockResolvedValue({ error: null });
    const { GET } = await import('../src/app/auth/callback/route');

    const req = new NextRequest(
      'http://localhost:3000/auth/callback?token_hash=hash-999&type=recovery'
    );
    const res = await GET(req);

    expect(mockVerifyOtp).toHaveBeenCalledWith({ token_hash: 'hash-999', type: 'recovery' });
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost:3000/auth?mode=password&verified=1');
    expect(res.cookies.get('sb-auth-token')?.value).toBe('otp-session-jwt');
  });

  it('blocks off-origin next redirects and forwards verification failures', async () => {
    mockExchangeCodeForSession.mockResolvedValue({ error: null });
    const { GET } = await import('../src/app/auth/callback/route');

    const safeReq = new NextRequest(
      'http://localhost:3000/auth/callback?code=ok&next=https://evil.example/steal'
    );
    const safeRes = await GET(safeReq);
    expect(safeRes.headers.get('location')).toBe('http://localhost:3000/auth?verified=1');

    mockExchangeCodeForSession.mockResolvedValue({ error: { message: 'PKCE verifier missing' } });
    const failReq = new NextRequest('http://localhost:3000/auth/callback?code=bad');
    const failRes = await GET(failReq);
    expect(failRes.headers.get('location')).toBe(
      'http://localhost:3000/auth?error=verification&error_description=PKCE+verifier+missing'
    );
  });

  it('delegates to client Supabase when service role or mailer is unconfigured, and uses admin generateLink when both are configured', async () => {
    const { POST } = await import('../src/app/api/auth/user/route');

    const clientFallbackRes = await POST(
      new Request('http://localhost:3000/api/auth/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'signup',
          name: 'Aarav',
          email: 'aarav@buildvista.in',
          password: 'Password123!',
        }),
      })
    );
    const fallbackJson = await clientFallbackRes.json();
    expect(clientFallbackRes.status).toBe(200);
    expect(fallbackJson.useClientSupabase).toBe(true);

    // Now enable SUPABASE_SERVICE_ROLE_KEY + RESEND_API_KEY
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-secret';
    process.env.RESEND_API_KEY = 're_test_123';
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, text: async () => '' });
    vi.stubGlobal('fetch', fetchMock);

    mockGenerateLink.mockResolvedValueOnce({
      data: {
        user: { id: 'uid-1', email: 'aarav@buildvista.in' },
        properties: { hashed_token: 'signup-hash-1', action_link: 'https://example.supabase.co/verify' },
      },
      error: null,
    });

    const signupRes = await POST(
      new Request('http://localhost:3000/api/auth/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000' },
        body: JSON.stringify({
          mode: 'signup',
          name: 'Aarav',
          email: 'aarav@buildvista.in',
          password: 'Password123!',
        }),
      })
    );
    const signupJson = await signupRes.json();
    expect(signupRes.status).toBe(200);
    expect(signupJson.ok).toBe(true);
    expect(signupJson.pendingVerification).toBe(true);
    expect(mockGenerateLink).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'signup', email: 'aarav@buildvista.in' })
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);

    mockGenerateLink.mockResolvedValueOnce({
      data: {
        user: { id: 'uid-1', email: 'aarav@buildvista.in' },
        properties: { hashed_token: 'recovery-hash-1', action_link: 'https://example.supabase.co/recover' },
      },
      error: null,
    });

    const recoveryRes = await POST(
      new Request('http://localhost:3000/api/auth/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', host: 'localhost:3000' },
        body: JSON.stringify({
          mode: 'recovery',
          email: 'aarav@buildvista.in',
        }),
      })
    );
    const recoveryJson = await recoveryRes.json();
    expect(recoveryRes.status).toBe(200);
    expect(recoveryJson.ok).toBe(true);
    expect(mockGenerateLink).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'recovery', email: 'aarav@buildvista.in' })
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
