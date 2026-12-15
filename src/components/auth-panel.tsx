'use client';

import { useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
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
}: {
  onDone: (u?: Identity, redirectTo?: string) => void;
  tell: (s: string) => void;
  onGoRegister: () => void;
  promptNote?: string;
}) {
  const [role, setRole] = useState<'seller' | 'admin' | 'buyer'>('buyer');
  const [mode, setMode] = useState<'signin' | 'signup' | 'recovery' | 'password'>('signin');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signInWithGoogle() {
    setBusy(true);
    setError('');
    try {
      if (configured) {
        const { error } = await browserDb().auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: `${location.origin}/auth/callback?next=%2Fprojects` },
        });
        if (error) throw error;
        return;
      }

      const checkRes = await fetch('/api/auth/google?check=1', { cache: 'no-store' });
      const checkJson = (await checkRes.json().catch(() => ({}))) as { available?: boolean };
      if (checkJson.available) {
        window.location.assign('/api/auth/google?next=%2Fprojects');
        return;
      }

      const fallbackRes = await fetch('/api/auth/google', { cache: 'no-store' });
      const fallbackJson = (await fallbackRes.json().catch(() => ({}))) as { error?: string };
      throw new Error(
        fallbackJson.error ||
          'Google Sign-In requires NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY or GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in .env.local.'
      );
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  async function submitRoleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = new FormData(e.currentTarget);
      const email = String(data.get('email') ?? '').trim();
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
    try {
      const data = new FormData(e.currentTarget);
      const name = String(data.get('name') ?? '').trim();
      const email = String(data.get('email') ?? '').trim();
      const password = String(data.get('password') ?? '');

      if (!configured) {
        const res = await fetch('/api/auth/user', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode, name, email, password }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Unable to complete request.');

        if (mode === 'recovery') {
          tell(json.message || 'Recovery guidance shown.');
        } else if (mode === 'password') {
          tell('Password updated.');
          setMode('signin');
        } else {
          tell(mode === 'signup' ? 'Account created and signed in.' : 'Signed in.');
          onDone({
            id: json.user.id,
            name: json.user.name,
            role: 'buyer',
            demo: false,
            email: json.user.email,
          });
        }
        return;
      }

      const db = browserDb();
      const response =
        mode === 'signup'
          ? await db.auth.signUp({
              email,
              password,
              options: {
                data: { name },
                emailRedirectTo: `${location.origin}/auth/callback`,
              },
            })
          : mode === 'recovery'
          ? await db.auth.resetPasswordForEmail(email, {
              redirectTo: `${location.origin}/auth/callback`,
            })
          : mode === 'password'
          ? await db.auth.updateUser({ password })
          : await db.auth.signInWithPassword({ email, password });
      if (response.error) throw response.error;
      if (mode === 'signup') tell('Check your email to verify your account, then sign in.');
      else if (mode === 'recovery') {
        tell('Password reset email requested. Follow the link, then choose Set new password.');
      } else {
        tell(mode === 'password' ? 'Password updated.' : 'Signed in.');
        onDone();
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-content">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img src="/images/buildvista-icon.png" alt="Buildvista" className="h-11 w-11 object-contain" />
          <span className="text-lg font-bold tracking-tight text-[#152423]">
            Build<span style={{ color: '#0E8C84' }}>vista</span>
          </span>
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
          : 'Buyer Sign In'}
      </h2>
      <p className="muted">
        {role === 'admin'
          ? 'Sign in with administrator credentials to verify seller requests.'
          : role === 'seller'
          ? 'Sign in with your approved seller email and password.'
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
            {mode !== 'password' && (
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
            )}
            {mode !== 'recovery' && (
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  minLength={8}
                  required
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  placeholder="At least 8 characters"
                />
              </label>
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="button primary full" disabled={busy}>
              {busy
                ? 'Please wait…'
                : mode === 'signup'
                ? 'Create account'
                : mode === 'recovery'
                ? 'Send recovery email'
                : mode === 'password'
                ? 'Update password'
                : 'Sign in'}
              <ArrowRight size={17} />
            </button>
          </form>
          <div className="auth-links">
            <button type="button" onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}>
              {mode === 'signup' ? 'Already have an account? Sign in' : 'Create an account'}
            </button>
            <button type="button" onClick={() => setMode('recovery')}>
              Forgot password?
            </button>
            <button type="button" onClick={() => setMode('password')}>
              Set new password
            </button>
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
