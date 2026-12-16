'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldAlert,
} from 'lucide-react';
import BrandWordmark from '@/components/brand-wordmark';
import { browserDb, configured } from '@/lib/supabase-browser';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [supabaseRecovery, setSupabaseRecovery] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [checking, setChecking] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Inline request-new-link state when expired/invalid
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');

  useEffect(() => {
    let active = true;

    async function inspectLink() {
      const sp = new URLSearchParams(window.location.search);
      const urlToken = (sp.get('token') ?? '').trim();
      const urlCode = (sp.get('code') ?? '').trim();
      const hashRaw = window.location.hash.replace(/^#/, '');
      const hashParams = new URLSearchParams(hashRaw);
      const hashAccessToken = hashParams.get('access_token');
      const hashRefreshToken = hashParams.get('refresh_token');
      const hashType = hashParams.get('type');
      const urlError =
        sp.get('error_description') ||
        hashParams.get('error_description') ||
        sp.get('error') ||
        hashParams.get('error');

      if (urlError) {
        if (!active) return;
        setTokenValid(false);
        setTokenError(urlError);
        setChecking(false);
        return;
      }

      if (urlToken) {
        setToken(urlToken);
        try {
          const res = await fetch(
            `/api/auth/reset-password?token=${encodeURIComponent(urlToken)}`,
            { cache: 'no-store' }
          );
          const json = (await res.json()) as {
            valid?: boolean;
            maskedEmail?: string;
            error?: string;
          };
          if (!active) return;
          if (res.ok && json.valid) {
            setTokenValid(true);
            setMaskedEmail(json.maskedEmail || '');
          } else {
            setTokenValid(false);
            setTokenError(
              json.error || 'This password reset link is invalid or has expired.'
            );
          }
        } catch {
          if (!active) return;
          setTokenValid(false);
          setTokenError('Unable to verify your reset link. Please try requesting a new one.');
        } finally {
          if (active) setChecking(false);
        }
        return;
      }

      if (configured) {
        try {
          const db = browserDb();
          if (urlCode) {
            const { error } = await db.auth.exchangeCodeForSession(urlCode);
            if (error) throw error;
          } else if (hashAccessToken && hashRefreshToken && hashType === 'recovery') {
            const { error } = await db.auth.setSession({
              access_token: hashAccessToken,
              refresh_token: hashRefreshToken,
            });
            if (error) throw error;
          }

          const {
            data: { user },
          } = await db.auth.getUser();

          if (!active) return;
          if (user) {
            setSupabaseRecovery(true);
            setTokenValid(true);
            setMaskedEmail(user.email || '');
            setChecking(false);
            return;
          }
        } catch (err) {
          if (!active) return;
          setTokenValid(false);
          setTokenError(
            err instanceof Error ? err.message : 'Your password reset session is invalid or expired.'
          );
          setChecking(false);
          return;
        }
      }

      if (!active) return;
      setTokenValid(false);
      setTokenError('Your password reset token is missing, invalid, or expired.');
      setChecking(false);
    }

    void inspectLink();
    return () => {
      active = false;
    };
  }, []);

  const hasLength = newPassword.length >= 8;
  const hasUpperAndLower = /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword);
  const hasNumberOrSymbol = /[0-9!@#$%^&*(),.?":{}|<>_\-+=]/.test(newPassword);
  const passwordsMatch = Boolean(confirmPassword) && newPassword === confirmPassword;

  async function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');

    if (!hasLength || !hasUpperAndLower || !hasNumberOrSymbol) {
      setFormError(
        'Password must be at least 8 characters and include uppercase letters, lowercase letters, and a number or symbol.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setFormError('New password and confirm password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          supabaseRecovery,
          newPassword,
          confirmPassword,
        }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Could not reset password.');
      }

      if (configured) {
        await browserDb().auth.signOut().catch(() => {});
      }

      setSuccessMessage(
        json.message ||
          'Your password has been reset successfully. You can now sign in using your new password.'
      );

      setTimeout(() => {
        router.replace('/');
      }, 1800);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequestNewLink(e: React.FormEvent) {
    e.preventDefault();
    setResending(true);
    setResendError('');
    setResendMessage('');
    setDevResetUrl('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resendEmail.trim().toLowerCase() }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        devResetUrl?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || 'Unable to send reset link.');
      }
      setResendMessage(json.message || 'Password reset link sent.');
      if (json.devResetUrl) {
        setDevResetUrl(json.devResetUrl);
      }
    } catch (err) {
      setResendError(err instanceof Error ? err.message : 'Could not send reset link.');
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#EAF4F2] px-4 py-10 text-[#152423]">
      <div className="w-full max-w-md border border-[#CFE3E0] bg-white p-8 shadow-[0_18px_45px_rgba(14,140,132,0.1)]">
        {/* Header Branding */}
        <div className="mb-6 flex items-center justify-between border-b border-[#CFE3E0] pb-4">
          <Link href="/" className="inline-flex items-center" aria-label="Buildvista Home">
            <BrandWordmark />
          </Link>
          <span className="border border-[#CFE3E0] bg-[#EAF4F2] px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-[#0E8C84]">
            Security
          </span>
        </div>

        <h1 className="!m-0 text-2xl font-bold tracking-tight text-[#152423]">
          Reset Password
        </h1>

        {checking ? (
          <div className="mt-6 space-y-3 py-4" aria-busy="true">
            <div className="h-4 w-3/4 animate-pulse bg-[#CFE3E0]/70" />
            <div className="h-10 w-full animate-pulse bg-[#EAF4F2]" />
            <div className="h-10 w-full animate-pulse bg-[#EAF4F2]" />
          </div>
        ) : successMessage ? (
          <div className="mt-5 space-y-4">
            <div
              role="status"
              className="flex items-start gap-3 border border-[#0E8C84] bg-[#EAF4F2] p-4 text-sm text-[#152423]"
            >
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-[#0E8C84]" />
              <div>
                <p className="!m-0 font-semibold">{successMessage}</p>
                <p className="mt-1.5 text-xs text-[#48605E]">
                  Redirecting you to the BuildVista Home Page…
                </p>
              </div>
            </div>
            <Link
              href="/"
              className="button primary full !rounded-none !bg-[#0E8C84] text-center hover:!bg-[#E85D4A]"
            >
              Go to Home Page <ArrowRight size={16} />
            </Link>
          </div>
        ) : !tokenValid ? (
          <div className="mt-5 space-y-5">
            <div
              role="alert"
              className="flex items-start gap-3 border border-[#E85D4A]/45 bg-[#E85D4A]/10 p-4 text-sm text-[#2B010B]"
            >
              <ShieldAlert size={20} className="mt-0.5 shrink-0 text-[#E85D4A]" />
              <div>
                <p className="!m-0 font-semibold">Reset Link Unavailable</p>
                <p className="mt-1 text-xs">{tokenError}</p>
              </div>
            </div>

            <form
              onSubmit={handleRequestNewLink}
              className="space-y-3 border border-[#CFE3E0] bg-[#EAF4F2]/50 p-4"
            >
              <p className="!m-0 text-xs font-semibold uppercase tracking-wider text-[#0E8C84]">
                Request a New Reset Link
              </p>
              <label className="block text-xs font-medium text-[#152423]">
                Registered email address
                <input
                  type="email"
                  required
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full border border-[#CFE3E0] bg-white px-3 py-2 text-sm text-[#152423] outline-none focus:border-[#0E8C84]"
                />
              </label>
              {resendError && (
                <p className="!m-0 text-xs font-medium text-[#E85D4A]" role="alert">
                  {resendError}
                </p>
              )}
              {resendMessage && (
                <p className="!m-0 text-xs font-medium text-[#0E8C84]" role="status">
                  {resendMessage}
                </p>
              )}
              {devResetUrl && (
                <p className="!m-0 text-xs">
                  <a
                    href={devResetUrl}
                    className="font-semibold text-[#0E8C84] underline hover:text-[#E85D4A]"
                  >
                    Open newly generated reset link →
                  </a>
                </p>
              )}
              <button
                type="submit"
                disabled={resending}
                className="button primary full !rounded-none !bg-[#0E8C84] hover:!bg-[#E85D4A]"
              >
                <Mail size={15} />
                {resending ? 'Sending link…' : 'Send New Reset Link'}
              </button>
            </form>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E8C84] hover:text-[#E85D4A]"
            >
              <ArrowLeft size={14} />
              Back to Home Page
            </Link>
          </div>
        ) : (
          <form onSubmit={handleResetSubmit} className="mt-5 space-y-4">
            <p className="!m-0 text-xs leading-relaxed text-[#48605E]">
              {maskedEmail
                ? `Create a strong new password for ${maskedEmail}.`
                : 'Enter a strong new password for your BuildVista account.'}
            </p>

            {/* New Password */}
            <div>
              <label
                htmlFor="reset-new-password"
                className="mb-1 block text-xs font-semibold text-[#152423]"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  id="reset-new-password"
                  type={showNew ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  className="w-full border border-[#CFE3E0] bg-white px-3 py-2.5 pr-10 text-sm text-[#152423] outline-none focus:border-[#0E8C84]"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#48605E] hover:text-[#0E8C84]"
                >
                  {showNew ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="reset-confirm-password"
                className="mb-1 block text-xs font-semibold text-[#152423]"
              >
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="reset-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  className="w-full border border-[#CFE3E0] bg-white px-3 py-2.5 pr-10 text-sm text-[#152423] outline-none focus:border-[#0E8C84]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#48605E] hover:text-[#0E8C84]"
                >
                  {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Strength Checklist */}
            <div className="space-y-1 border border-[#CFE3E0] bg-[#EAF4F2]/60 p-3 text-[11px] text-[#48605E]">
              <div className={hasLength ? 'font-semibold text-[#0E8C84]' : ''}>
                • At least 8 characters
              </div>
              <div className={hasUpperAndLower ? 'font-semibold text-[#0E8C84]' : ''}>
                • Contains both uppercase and lowercase letters
              </div>
              <div className={hasNumberOrSymbol ? 'font-semibold text-[#0E8C84]' : ''}>
                • Contains at least one number or symbol
              </div>
              {confirmPassword && (
                <div
                  className={
                    passwordsMatch
                      ? 'font-semibold text-[#0E8C84]'
                      : 'font-semibold text-[#E85D4A]'
                  }
                >
                  • {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
                </div>
              )}
            </div>

            {formError && (
              <p className="!m-0 text-xs font-semibold text-[#E85D4A]" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="button primary full !rounded-none !bg-[#0E8C84] hover:!bg-[#E85D4A]"
            >
              <KeyRound size={16} />
              {submitting ? 'Resetting password…' : 'Reset Password'}
            </button>

            <div className="pt-1 text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#48605E] hover:text-[#0E8C84]"
              >
                <ArrowLeft size={13} />
                Return to BuildVista Home
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
