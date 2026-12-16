'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2, Eye, EyeOff, MailCheck } from 'lucide-react';
import { browserDb, configured } from '@/lib/supabase-browser';

export type Identity = {
  id: string;
  name: string;
  role: 'buyer' | 'seller' | 'admin';
  demo: boolean;
  email?: string;
};

type AuthMode = 'signin' | 'signup' | 'recovery' | 'password';

function formatAuthError(err: unknown, fallback: string): { message: string; unconfirmed?: boolean } {
  const anyErr = err as { message?: string; code?: string; status?: number } | null;
  const raw = anyErr?.message || (err instanceof Error ? err.message : fallback);
  const code = anyErr?.code || '';

  if (
    code === 'over_email_send_rate_limit' ||
    anyErr?.status === 429 ||
    /rate limit/i.test(raw)
  ) {
    return {
      message:
        'Supabase email rate limit reached (2 emails/hour on its built-in mailer). Confirmation/reset mail could not be sent and new signups are blocked until Custom SMTP is configured in Supabase Authentication settings (or SUPABASE_SERVICE_ROLE_KEY + SMTP/RESEND_API_KEY in .env.local).',
    };
  }

  if (/error sending (confirmation|recovery|magic link)/i.test(raw) || /smtp/i.test(raw)) {
    return {
      message:
        'Supabase could not send the email through its mailer. Configure Custom SMTP in Supabase Dashboard -> Authentication -> SMTP Settings (or add SUPABASE_SERVICE_ROLE_KEY and SMTP/RESEND_API_KEY in .env.local).',
    };
  }

  if (code === 'email_not_confirmed' || /email not confirmed/i.test(raw)) {
    return {
      message:
        'Your email address is not verified yet. Check your inbox or click "Resend confirmation email" below.',
      unconfirmed: true,
    };
  }

  if (/auth session missing/i.test(raw)) {
    return {
      message:
        'Open the password reset link from your email first (or sign in) before setting a new password.',
    };
  }

  return { message: raw || fallback };
}

export default function AuthPanel({
  onDone,
  tell,
  onGoRegister,
  promptNote,
  initialError = '',
}: {
  onDone: (u?: Identity, redirectTo?: string) => void;
  tell: (s: string) => void;
  onGoRegister: () => void;
  promptNote?: string;
  initialError?: string;
}) {
  const [role, setRole] = useState<'seller' | 'admin' | 'buyer'>('buyer');
  const [mode, setMode] = useState<AuthMode>('signin');
  const [emailInput, setEmailInput] = useState('');
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [notice, setNotice] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (initialError) {
      setError(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const search = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));

    const urlError = search.get('error') || hashParams.get('error');
    const urlErrorDesc =
      search.get('error_description') || hashParams.get('error_description');
    const urlMode = search.get('mode');
    const urlType = search.get('type') || hashParams.get('type');
    const verified = search.get('verified');

    if (urlError) {
      setRole('buyer');
      if (urlError === 'not_configured') {
        setError('Supabase environment variables are not configured.');
      } else if (urlErrorDesc) {
        setError(urlErrorDesc);
      } else {
        setError(
          'Email verification or reset link could not be completed (it may have expired or been opened in another browser). Try signing in or requesting a new link.'
        );
      }
    } else if (urlMode === 'password' || urlType === 'recovery') {
      setRole('buyer');
      setMode('password');
      setNotice('Reset link verified. Enter your new password below.');
    } else if (verified === '1') {
      setRole('buyer');
      setNotice('Email verified! You can sign in below or continue to your workspace.');
    }

    if (!configured) return;

    const {
      data: { subscription },
    } = browserDb().auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRole('buyer');
        setMode('password');
        setError('');
        setNotice('Recovery session verified. Enter your new password below.');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError('');
    setNotice('');
    setDevResetUrl('');
  }

  async function signInWithGoogle() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (configured) {
        const { error: oauthErr } = await browserDb().auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/auth/callback?next=%2F`,
            queryParams: {
              prompt: 'select_account',
            },
          },
        });
        if (oauthErr) throw oauthErr;
        return;
      }

      const checkRes = await fetch('/api/auth/google?check=1', { cache: 'no-store' });
      const checkJson = (await checkRes.json().catch(() => ({}))) as { available?: boolean };
      if (checkJson.available) {
        window.location.assign('/api/auth/google?next=%2F');
        return;
      }

      const fallbackRes = await fetch('/api/auth/google', { cache: 'no-store' });
      const fallbackJson = (await fallbackRes.json().catch(() => ({}))) as { error?: string };
      throw new Error(
        fallbackJson.error ||
        'Google Sign-In requires Supabase Google authentication or GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET.'
      );
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  async function handleResendConfirmation() {
    const targetEmail = (pendingVerificationEmail || emailInput).trim();
    if (!targetEmail) {
      setError('Enter your email address first so we can resend the confirmation email.');
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');
    try {
      const serverRes = await fetch('/api/auth/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'resend', email: targetEmail }),
      });
      const serverJson = (await serverRes.json().catch(() => ({}))) as {
        useClientSupabase?: boolean;
        message?: string;
        error?: string;
      };

      if (!serverRes.ok) {
        throw new Error(serverJson.error || 'Unable to resend confirmation email.');
      }

      if (!serverJson.useClientSupabase) {
        const msg = serverJson.message || `Confirmation email resent to ${targetEmail}.`;
        setNotice(msg);
        tell(msg);
        return;
      }

      const db = browserDb();
      const { error: resendErr } = await db.auth.resend({
        type: 'signup',
        email: targetEmail,
        options: { emailRedirectTo: `${location.origin}/auth/callback` },
      });
      if (resendErr) throw resendErr;

      const msg = `Confirmation email resent to ${targetEmail}. Check your inbox and spam folder.`;
      setNotice(msg);
      tell(msg);
    } catch (e) {
      const formatted = formatAuthError(e, 'Unable to resend confirmation email.');
      setError(formatted.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitRoleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = new FormData(e.currentTarget);
      const email = String(data.get('email') ?? '').trim().toLowerCase();
      const password = String(data.get('password') ?? '');
      const res = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: role === 'admin' ? 'admin' : 'seller', email, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Sign in failed.');
      tell(role === 'admin' ? 'Signed in as BuildVista Admin.' : 'Signed in to your Seller account.');
      onDone(
        {
          id: json.user.id,
          name: json.user.name,
          role: json.user.role,
          demo: false,
          email: json.user.email,
        },
        role === 'admin' ? 'admin' : 'sell'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  }

  async function submitUserAuth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    setDevResetUrl('');
    try {
      const data = new FormData(e.currentTarget);
      const name = String(data.get('name') ?? '').trim();
      const email = String(data.get('email') ?? emailInput).trim().toLowerCase();
      const password = String(data.get('password') ?? '');

      if (mode === 'recovery') {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const json = (await res.json()) as {
          error?: string;
          message?: string;
          devResetUrl?: string;
        };
        if (!res.ok) throw new Error(json.error || 'Unable to complete request.');
        const msg =
          json.message || 'Password reset link has been sent to your registered email address.';
        if (json.devResetUrl) {
          setDevResetUrl(json.devResetUrl);
        }
        setNotice(msg);
        tell(msg);
        return;
      }

      if (mode === 'signin') {
        const res = await fetch('/api/auth/user', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'signin', email, password }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Invalid email address or password.');
        tell('Signed in.');
        onDone({
          id: json.user.id,
          name: json.user.name,
          role: 'buyer',
          demo: false,
          email: json.user.email,
        });
        return;
      }

      if (mode === 'signup') {
        const serverRes = await fetch('/api/auth/user', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'signup',
            name,
            email,
            password,
            directSession: !configured,
          }),
        });
        const serverJson = (await serverRes.json().catch(() => ({}))) as {
          useClientSupabase?: boolean;
          message?: string;
          error?: string;
          user?: { id: string; name: string; email: string };
        };

        if (!serverRes.ok) {
          throw new Error(serverJson.error || 'Unable to create account.');
        }

        if (serverJson.user) {
          tell('Account created and signed in.');
          onDone({
            id: serverJson.user.id,
            name: serverJson.user.name,
            role: 'buyer',
            demo: false,
            email: serverJson.user.email,
          });
          return;
        }

        if (serverJson.useClientSupabase) {
          const directRes = await fetch('/api/auth/user', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: 'signup',
              name,
              email,
              password,
              directSession: true,
            }),
          });
          const directJson = (await directRes.json().catch(() => ({}))) as {
            error?: string;
            user?: { id: string; name: string; email: string };
          };
          if (!directRes.ok || !directJson.user) {
            throw new Error(directJson.error || 'Unable to create account.');
          }
          tell('Account created and signed in.');
          onDone({
            id: directJson.user.id,
            name: directJson.user.name,
            role: 'buyer',
            demo: false,
            email: directJson.user.email,
          });
          return;
        }

        const msg =
          serverJson.message ||
          `Account created! Check ${email} to verify your email, then sign in.`;
        setPendingVerificationEmail(email);
        setNotice(msg);
        tell(msg);
        return;
      }

      // mode === 'password'
      if (!configured) {
        const res = await fetch('/api/auth/user', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'password', password }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Unable to update password.');
        setNotice('Password updated. You can now sign in with your new password.');
        tell('Password updated.');
        setMode('signin');
        return;
      }

      const db = browserDb();
      const { data: sessionData } = await db.auth.getSession();
      if (!sessionData.session) {
        throw new Error(
          'Open the password reset link from your email first (or sign in) before setting a new password.'
        );
      }
      const response = await db.auth.updateUser({ password });
      if (response.error) throw response.error;
      if (typeof window !== 'undefined' && window.location.pathname === '/auth') {
        window.history.replaceState({}, '', '/auth');
      }
      tell('Password updated.');
      onDone();
    } catch (e) {
      const formatted = formatAuthError(e, 'Unable to complete authentication request.');
      if (formatted.unconfirmed) {
        const email = emailInput.trim();
        if (email) setPendingVerificationEmail(email);
      }
      setError(formatted.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-content">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img src="/images/buildvista-icon.png" alt="Buildvista" className="h-11 w-11 object-contain" />
          <div className="flex flex-col leading-none">
            <span className="text-lg font-bold tracking-tight text-[#152423]">
              Build<span style={{ color: '#0E8C84' }}>vista</span>
            </span>
            <span className="mt-[2px] text-[10px] font-medium text-[#2B010B]">
              Visualize, plan and construct.
            </span>
          </div>
        </div>
        <span className="rounded-full border border-[#cfe3e0] bg-[#eaf4f2] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0e8c84]">
          Account Sign In
        </span>
      </div>

      {promptNote && (
        <p className="mb-4 rounded-xl border border-[#cfe3e0] bg-[#eaf4f2] px-3.5 py-2.5 text-xs font-medium text-[#152423]">
          {promptNote}
        </p>
      )}

      <h2>
        {role === 'admin'
          ? 'Administrator Sign In'
          : role === 'seller'
            ? 'Seller Sign In'
            : mode === 'signup'
              ? 'Create Buyer Account'
              : mode === 'recovery'
                ? 'Reset Password'
                : mode === 'password'
                  ? 'Set New Password'
                  : 'Buyer Sign In'}
      </h2>
      <p className="muted">
        {role === 'admin'
          ? 'Sign in with administrator credentials to verify seller requests.'
          : role === 'seller'
            ? 'Sign in with your approved seller email and password.'
            : mode === 'recovery'
              ? 'Enter your registered email address to receive a password reset link.'
              : mode === 'password'
                ? 'Enter a new password (at least 8 characters) for your account.'
                : 'Sign in as a buyer/member to explore properties, save designs, and request site visits.'}
      </p>

      <div
        role="tablist"
        aria-label="Select sign in role"
        className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl border border-[#cfe3e0] bg-[#eaf4f2] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={role === 'buyer'}
          onClick={() => {
            setRole('buyer');
            setError('');
            setNotice('');
          }}
          className={`rounded-lg py-2.5 text-xs font-semibold transition ${role === 'buyer'
              ? 'bg-[#0e8c84] text-white shadow-xs'
              : 'text-[#152423] hover:text-[#0e8c84]'
            }`}
        >
          User
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={role === 'seller'}
          onClick={() => {
            setRole('seller');
            setError('');
            setNotice('');
          }}
          className={`rounded-lg py-2.5 text-xs font-semibold transition ${role === 'seller'
              ? 'bg-[#0e8c84] text-white shadow-xs'
              : 'text-[#152423] hover:text-[#0e8c84]'
            }`}
        >
          Seller
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={role === 'admin'}
          onClick={() => {
            setRole('admin');
            setError('');
            setNotice('');
          }}
          className={`rounded-lg py-2.5 text-xs font-semibold transition ${role === 'admin'
              ? 'bg-[#2b010b] text-white shadow-xs'
              : 'text-[#152423] hover:text-[#2b010b]'
            }`}
        >
          Admin
        </button>
      </div>

      {role !== 'buyer' ? (
        <>
          <form onSubmit={submitRoleSignIn} className="mt-5 space-y-3.5">
            <label>
              Email address
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder={role === 'admin' ? 'admin@buildvista.in' : 'seller@example.com'}
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Enter your password"
              />
            </label>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="button primary full !rounded-xl" disabled={busy}>
              {busy ? 'Signing in…' : role === 'admin' ? 'Sign In as Admin' : 'Sign In as Seller'}{' '}
              <ArrowRight size={17} />
            </button>
          </form>
          {role === 'seller' && (
            <div className="mt-4 flex items-center justify-between text-xs text-[#48605e]">
              <span>Not registered as a seller yet?</span>
              <button
                type="button"
                onClick={onGoRegister}
                className="font-semibold text-[#0e8c84] hover:text-[#e85d4a]"
              >
                Register on Sell a Property →
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {(mode === 'signin' || mode === 'signup') && (
            <button
              type="button"
              className="button secondary full mt-4"
              disabled={busy}
              onClick={signInWithGoogle}
            >
              {busy ? 'Please wait…' : 'Continue with Google'}
            </button>
          )}
          <form onSubmit={submitUserAuth}>
            {mode === 'signup' && (
              <label>
                Your name
                <input name="name" required autoComplete="name" maxLength={80} />
              </label>
            )}
            {mode !== 'password' && (
              <label>
                Email address
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@example.com"
                />
              </label>
            )}
            {mode !== 'recovery' && (
              <div className="mb-3">
                <label htmlFor="auth-user-password" className="!mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-user-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    minLength={mode === 'signin' ? 1 : 8}
                    required
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    placeholder={
                      mode === 'signin'
                        ? 'Enter your password'
                        : 'At least 8 characters (upper, lower & number)'
                    }
                    className="!mt-0 !pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#48605E] hover:text-[#0E8C84]"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}
            {notice && (
              <div
                role="status"
                className="mb-3 flex flex-col gap-1 rounded-xl border border-[#0e8c84]/35 bg-[#eaf4f2] px-3.5 py-2.5 text-xs font-medium text-[#152423]"
              >
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#0e8c84]" />
                  <span>{notice}</span>
                </div>
                {devResetUrl && (
                  <a
                    href={devResetUrl}
                    className="ml-6 font-semibold text-[#0E8C84] underline hover:text-[#E85D4A]"
                  >
                    Open Reset Password Page →
                  </a>
                )}
              </div>
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            {configured && pendingVerificationEmail && (mode === 'signup' || mode === 'signin') && (
              <button
                type="button"
                disabled={busy}
                onClick={handleResendConfirmation}
                className="mb-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#cfe3e0] bg-[#eaf4f2] px-3.5 py-2 text-xs font-semibold text-[#0e8c84] transition hover:border-[#0e8c84] disabled:opacity-60"
              >
                <MailCheck size={14} />
                Resend confirmation email to {pendingVerificationEmail}
              </button>
            )}
            <button className="button primary full" disabled={busy}>
              {busy
                ? 'Please wait…'
                : mode === 'signup'
                  ? 'Create account'
                  : mode === 'recovery'
                    ? 'Send recovery email'
                    : 'Sign in'}
              <ArrowRight size={17} />
            </button>
          </form>
          <div className="auth-links">
            <button
              type="button"
              onClick={() => switchMode(mode === 'signup' ? 'signin' : 'signup')}
            >
              {mode === 'signup' ? 'Already have an account? Sign in' : 'Create an account'}
            </button>
            {mode !== 'recovery' && (
              <button type="button" onClick={() => switchMode('recovery')}>
                Forgot password?
              </button>
            )}
            {mode !== 'signin' && (
              <button type="button" onClick={() => switchMode('signin')}>
                Back to sign in
              </button>
            )}
          </div>
        </>
      )}

      <div className="demo-auth">
        <span>EXPLORE WITHOUT A LIVE ACCOUNT</span>
        <button
          type="button"
          className="button secondary full"
          onClick={() => onDone({ id: 'demo-buyer', name: 'Vishnu', role: 'buyer', demo: true })}
        >
          Continue as demo buyer <ArrowUpRight size={17} />
        </button>
        <small>Local sample data only. No real requests are sent.</small>
      </div>
    </div>
  );
}
