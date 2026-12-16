'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Eye, EyeOff } from 'lucide-react';
import { browserDb, configured } from '@/lib/supabase-browser';

export type Identity = {
  id: string;
  name: string;
  role: 'buyer' | 'seller' | 'admin';
  demo: boolean;
  email?: string;
};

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
  const [mode, setMode] = useState<'signin' | 'signup' | 'recovery'>('signin');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [infoMessage, setInfoMessage] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (initialError) {
      setError(initialError);
    }
  }, [initialError]);

  async function signInWithGoogle() {
    setBusy(true);
    setError('');
    setInfoMessage('');
    try {
      if (configured) {
        const { error: oauthErr } = await browserDb().auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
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
      setError(e instanceof Error ? e.message : 'Unable to start Google Sign In.');
      setBusy(false);
    }
  }

  async function submitRoleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setInfoMessage('');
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
    setInfoMessage('');
    setDevResetUrl('');

    try {
      const data = new FormData(e.currentTarget);
      const name = String(data.get('name') ?? '').trim();
      const email = String(data.get('email') ?? '').trim().toLowerCase();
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
        if (!res.ok) {
          throw new Error(json.error || 'Unable to send password reset email.');
        }
        const msg =
          json.message ||
          'A password reset link has been sent to your registered email address.';
        setInfoMessage(msg);
        if (json.devResetUrl) {
          setDevResetUrl(json.devResetUrl);
        }
        tell(msg);
        return;
      }

      const res = await fetch('/api/auth/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, name, email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Unable to sign in.');
      }

      tell(mode === 'signup' ? 'Account created and signed in.' : 'Signed in.');
      onDone({
        id: json.user.id,
        name: json.user.name,
        role: 'buyer',
        demo: false,
        email: json.user.email,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Authentication failed.');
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
          ? 'Create Account'
          : mode === 'recovery'
          ? 'Forgot Password'
          : 'Sign In'}
      </h2>
      <p className="muted">
        {role === 'admin'
          ? 'Sign in with administrator credentials to verify seller requests.'
          : role === 'seller'
          ? 'Sign in with your approved seller email and password.'
          : mode === 'recovery'
          ? 'Enter your registered email address to receive a password reset link.'
          : 'Sign in to explore properties, save designs, and request site visits.'}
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
            setInfoMessage('');
          }}
          className={`rounded-lg py-2.5 text-xs font-semibold transition ${
            role === 'buyer'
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
            setInfoMessage('');
          }}
          className={`rounded-lg py-2.5 text-xs font-semibold transition ${
            role === 'seller'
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
            setInfoMessage('');
          }}
          className={`rounded-lg py-2.5 text-xs font-semibold transition ${
            role === 'admin'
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
            <label>
              Email address
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>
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
                    minLength={mode === 'signup' ? 8 : 1}
                    required
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    placeholder={
                      mode === 'signup'
                        ? 'At least 8 characters (upper, lower & number)'
                        : 'Enter your password'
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
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            {infoMessage && (
              <div
                role="status"
                className="mt-2 rounded-xl border border-[#0E8C84]/40 bg-[#EAF4F2] px-3 py-2.5 text-xs text-[#152423]"
              >
                <p className="!m-0">{infoMessage}</p>
                {devResetUrl && (
                  <p className="mt-1.5 !mb-0">
                    <a
                      href={devResetUrl}
                      className="font-semibold text-[#0E8C84] underline hover:text-[#E85D4A]"
                    >
                      Open Reset Password Page →
                    </a>
                  </p>
                )}
              </div>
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
              onClick={() => {
                setMode(mode === 'signup' ? 'signin' : 'signup');
                setError('');
                setInfoMessage('');
              }}
            >
              {mode === 'signup' ? 'Already have an account? Sign in' : 'Create an account'}
            </button>
            {mode !== 'recovery' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('recovery');
                  setError('');
                  setInfoMessage('');
                }}
              >
                Forgot password?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                  setInfoMessage('');
                }}
              >
                Back to Sign In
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
