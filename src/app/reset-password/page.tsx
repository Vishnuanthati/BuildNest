'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import BrandWordmark from '@/components/brand-wordmark';
import { browserDb, configured } from '@/lib/supabase-browser';

type AccountRole = 'buyer' | 'seller' | 'admin';

const ROLE_LABELS: Record<AccountRole, string> = {
  buyer: 'User Account',
  seller: 'Seller Account',
  admin: 'Administrator Account',
};

const RECOVERY_SUCCESS_MESSAGE =
  'If an account exists with this email address, you will receive a password reset link shortly. Please check your inbox or spam folder.';

function getPasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  barColor: string;
  textColor: string;
} {
  if (!password) {
    return {
      score: 0,
      label: 'Enter a password',
      barColor: 'bg-[#E6DEC8]',
      textColor: 'text-[#6B5E48]',
    };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/[0-9!@#$%^&*(),.?":{}|<>_\-+=]/.test(password)) score += 1;
  if (password.length >= 12 && /[0-9]/.test(password) && /[!@#$%^&*(),.?":{}|<>_\-+=]/.test(password)) {
    score += 1;
  }
  if (score <= 1) {
    return {
      score: 1,
      label: 'Weak',
      barColor: 'bg-[#DBB42C]',
      textColor: 'text-[#DBB42C]',
    };
  }
  if (score === 2) {
    return {
      score: 2,
      label: 'Fair',
      barColor: 'bg-amber-500',
      textColor: 'text-amber-700',
    };
  }
  if (score === 3) {
    return {
      score: 3,
      label: 'Good',
      barColor: 'bg-[#926C15]',
      textColor: 'text-[#926C15]',
    };
  }
  return {
    score: 4,
    label: 'Strong',
    barColor: 'bg-[#76550F]',
    textColor: 'text-[#76550F]',
  };
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [tokenRole, setTokenRole] = useState<AccountRole>('buyer');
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

  // Expired/invalid request-new-link state (no token/link exposure)
  const [resendRole, setResendRole] = useState<AccountRole>('buyer');
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendSent, setResendSent] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState('');
  const [cooldownsByKey, setCooldownsByKey] = useState<Record<string, number>>({});
  const [nowMs, setNowMs] = useState(() => Date.now());

  const hasActiveCooldown = useMemo(
    () => Object.values(cooldownsByKey).some((until) => until > nowMs),
    [cooldownsByKey, nowMs]
  );

  useEffect(() => {
    if (!hasActiveCooldown) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hasActiveCooldown]);

  const currentCooldownKey = `${resendRole}:${resendEmail.trim().toLowerCase()}`;
  const resendCooldownSeconds = Math.max(
    0,
    Math.ceil(((cooldownsByKey[currentCooldownKey] ?? 0) - nowMs) / 1000)
  );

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
            role?: AccountRole;
            maskedEmail?: string;
            error?: string;
          };
          if (!active) return;
          if (res.ok && json.valid) {
            setTokenValid(true);
            setTokenRole(json.role ?? 'buyer');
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
          setTokenError('Unable to verify your reset link. Please request a new reset link.');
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
            setTokenRole('buyer');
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
      setTokenError('Unauthorized access or missing token. Open the reset link from your email.');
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
  const strength = getPasswordStrength(newPassword);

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
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        role?: AccountRole;
      };
      if (!res.ok) {
        throw new Error(json.error || 'Could not update password.');
      }

      if (configured) {
        await browserDb().auth.signOut().catch(() => {});
      }

      const resolvedRole = json.role ?? tokenRole;
      setTokenRole(resolvedRole);
      setSuccessMessage(
        json.message ||
          'Your password has been reset successfully. You can now sign in using your new password.'
      );

      setTimeout(() => {
        router.replace(`/?signin=1&role=${encodeURIComponent(resolvedRole)}&reset=1`);
      }, 1600);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  }

  async function sendRecoveryRequest(emailValue: string, roleValue: AccountRole) {
    const normalized = emailValue.trim().toLowerCase();
    if (!normalized) {
      setResendError('Enter your registered email address.');
      return;
    }
    setResending(true);
    setResendError('');
    setResendMessage('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalized, role: roleValue }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        cooldownSeconds?: number;
        retryAfterSeconds?: number;
      };
      const key = `${roleValue}:${normalized}`;
      if (!res.ok) {
        if (res.status === 429 && typeof json.retryAfterSeconds === 'number') {
          const until = Date.now() + json.retryAfterSeconds * 1000;
          setCooldownsByKey((prev) => ({ ...prev, [key]: until }));
          setNowMs(Date.now());
        }
        throw new Error(json.error || 'Unable to send recovery email.');
      }
      const cooldown = json.cooldownSeconds ?? 60;
      setCooldownsByKey((prev) => ({ ...prev, [key]: Date.now() + cooldown * 1000 }));
      setNowMs(Date.now());
      setResendEmail(normalized);
      setResendSent(true);
      setResendMessage(json.message || RECOVERY_SUCCESS_MESSAGE);
    } catch (err) {
      setResendError(err instanceof Error ? err.message : 'Could not send reset email.');
    } finally {
      setResending(false);
    }
  }

  async function handleRequestNewLink(e: React.FormEvent) {
    e.preventDefault();
    await sendRecoveryRequest(resendEmail, resendRole);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFFFFF] px-4 py-10 text-[#1C1710]">
      <div className="w-full max-w-md border border-[#E6DEC8] bg-white p-8 shadow-[0_18px_45px_rgba(146,108,21,0.1)]">
        {/* Header Branding */}
        <div className="mb-6 flex items-center justify-between border-b border-[#E6DEC8] pb-4">
          <Link href="/" className="inline-flex items-center" aria-label="RealHouz Home">
            <BrandWordmark />
          </Link>
          <span className="border border-[#E6DEC8] bg-[#FFFFFF] px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-[#926C15]">
            Security
          </span>
        </div>

        <h1 className="!m-0 text-2xl font-bold tracking-tight text-[#1C1710]">
          Reset Password
        </h1>

        {checking ? (
          <div className="mt-6 space-y-3 py-4" aria-busy="true">
            <div className="h-4 w-3/4 animate-pulse bg-[#E6DEC8]/70" />
            <div className="h-10 w-full animate-pulse bg-[#FFFFFF]" />
            <div className="h-10 w-full animate-pulse bg-[#FFFFFF]" />
          </div>
        ) : successMessage ? (
          <div className="mt-5 space-y-4">
            <div
              role="status"
              className="flex items-start gap-3 border border-[#926C15] bg-[#FFFFFF] p-4 text-sm text-[#1C1710]"
            >
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-[#926C15]" />
              <div>
                <p className="!m-0 font-semibold">{successMessage}</p>
                <p className="mt-1.5 text-xs text-[#6B5E48]">
                  Redirecting you to Sign In…
                </p>
              </div>
            </div>
            <Link
              href={`/?signin=1&role=${encodeURIComponent(tokenRole)}&reset=1`}
              className="button primary full !rounded-none !bg-[#926C15] text-center hover:!bg-[#DBB42C]"
            >
              Go to Sign In <ArrowRight size={16} />
            </Link>
          </div>
        ) : !tokenValid ? (
          <div className="mt-5 space-y-5">
            <div
              role="alert"
              className="flex items-start gap-3 border border-[#DBB42C]/45 bg-[#DBB42C]/10 p-4 text-sm text-[#1C1710]"
            >
              <ShieldAlert size={20} className="mt-0.5 shrink-0 text-[#DBB42C]" />
              <div>
                <p className="!m-0 font-semibold">Reset Link Unavailable</p>
                <p className="mt-1 text-xs">{tokenError}</p>
              </div>
            </div>

            <div className="space-y-3 border border-[#E6DEC8] bg-[#FFFFFF]/50 p-4">
              <p className="!m-0 text-xs font-semibold uppercase tracking-wider text-[#926C15]">
                Request a New Reset Link
              </p>

              <div
                role="tablist"
                aria-label="Account role for recovery"
                className="grid grid-cols-3 gap-1 border border-[#E6DEC8] bg-white p-1"
              >
                {(['buyer', 'seller', 'admin'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="tab"
                    aria-selected={resendRole === r}
                    onClick={() => {
                      setResendRole(r);
                      setResendError('');
                      setResendSent(false);
                      setResendMessage('');
                    }}
                    className={`py-1.5 text-xs font-semibold transition ${
                      resendRole === r
                        ? r === 'admin'
                          ? 'bg-[#926C15] text-white'
                          : 'bg-[#926C15] text-white'
                        : 'text-[#1C1710] hover:text-[#926C15]'
                    }`}
                  >
                    {r === 'buyer' ? 'User' : r === 'seller' ? 'Seller' : 'Admin'}
                  </button>
                ))}
              </div>

              {resendSent ? (
                <div className="space-y-3">
                  <div
                    role="status"
                    className="flex items-start gap-2 border border-[#926C15]/40 bg-white p-3 text-xs text-[#1C1710]"
                  >
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#926C15]" />
                    <span>{resendMessage || RECOVERY_SUCCESS_MESSAGE}</span>
                  </div>
                  {resendError && (
                    <p className="!m-0 text-xs font-medium text-[#DBB42C]" role="alert">
                      {resendError}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={resending || resendCooldownSeconds > 0}
                    onClick={() => void sendRecoveryRequest(resendEmail, resendRole)}
                    className="button primary full !rounded-none !bg-[#926C15] hover:!bg-[#DBB42C] disabled:opacity-60"
                  >
                    {resending ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={14} />}
                    {resending
                      ? 'Sending email…'
                      : resendCooldownSeconds > 0
                        ? `Resend email (${resendCooldownSeconds}s)`
                        : 'Resend email'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResendSent(false);
                      setResendMessage('');
                      setResendError('');
                    }}
                    className="w-full text-center text-xs font-semibold text-[#926C15] hover:text-[#DBB42C]"
                  >
                    Change email address
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRequestNewLink} className="space-y-3">
                  <label className="block text-xs font-medium text-[#1C1710]">
                    Registered email address
                    <input
                      type="email"
                      required
                      value={resendEmail}
                      onChange={(e) => setResendEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1 w-full border border-[#E6DEC8] bg-white px-3 py-2 text-sm text-[#1C1710] outline-none focus:border-[#926C15]"
                    />
                  </label>
                  {resendError && (
                    <p className="!m-0 text-xs font-medium text-[#DBB42C]" role="alert">
                      {resendError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={resending || resendCooldownSeconds > 0}
                    className="button primary full !rounded-none !bg-[#926C15] hover:!bg-[#DBB42C] disabled:opacity-60"
                  >
                    {resending ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />}
                    {resending
                      ? 'Sending recovery email…'
                      : resendCooldownSeconds > 0
                        ? `Wait ${resendCooldownSeconds}s`
                        : 'Send recovery email'}
                  </button>
                </form>
              )}
            </div>

            <Link
              href="/?signin=1"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#926C15] hover:text-[#DBB42C]"
            >
              <ArrowLeft size={14} />
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleResetSubmit} className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="!m-0 text-xs leading-relaxed text-[#6B5E48]">
                {maskedEmail
                  ? `Create a strong new password for ${maskedEmail}.`
                  : 'Enter a strong new password for your RealHouz account.'}
              </p>
              <span className="border border-[#E6DEC8] bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1C1710]">
                {ROLE_LABELS[tokenRole]}
              </span>
            </div>

            {/* New Password */}
            <div>
              <label
                htmlFor="reset-new-password"
                className="mb-1 block text-xs font-semibold text-[#1C1710]"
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
                  className="w-full border border-[#E6DEC8] bg-white px-3 py-2.5 pr-10 text-sm text-[#1C1710] outline-none focus:border-[#926C15]"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B5E48] hover:text-[#926C15]"
                >
                  {showNew ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Password Strength Indicator */}
            <div className="space-y-1.5" aria-live="polite">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#6B5E48]">Password strength</span>
                <span className={`font-semibold ${strength.textColor}`}>{strength.label}</span>
              </div>
              <div
                className="grid grid-cols-4 gap-1.5"
                role="progressbar"
                aria-label="Password strength"
                aria-valuemin={0}
                aria-valuemax={4}
                aria-valuenow={strength.score}
              >
                {[1, 2, 3, 4].map((segment) => (
                  <span
                    key={segment}
                    className={`h-1.5 transition-colors duration-200 ${
                      strength.score >= segment ? strength.barColor : 'bg-[#E6DEC8]/70'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="reset-confirm-password"
                className="mb-1 block text-xs font-semibold text-[#1C1710]"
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
                  className="w-full border border-[#E6DEC8] bg-white px-3 py-2.5 pr-10 text-sm text-[#1C1710] outline-none focus:border-[#926C15]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B5E48] hover:text-[#926C15]"
                >
                  {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Strength Checklist */}
            <div className="space-y-1 border border-[#E6DEC8] bg-[#FFFFFF]/60 p-3 text-[11px] text-[#6B5E48]">
              <div className={hasLength ? 'font-semibold text-[#926C15]' : ''}>
                • At least 8 characters
              </div>
              <div className={hasUpperAndLower ? 'font-semibold text-[#926C15]' : ''}>
                • Contains both uppercase and lowercase letters
              </div>
              <div className={hasNumberOrSymbol ? 'font-semibold text-[#926C15]' : ''}>
                • Contains at least one number or symbol
              </div>
              {confirmPassword && (
                <div
                  className={
                    passwordsMatch
                      ? 'font-semibold text-[#926C15]'
                      : 'font-semibold text-[#DBB42C]'
                  }
                >
                  • {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
                </div>
              )}
            </div>

            {formError && (
              <p className="!m-0 text-xs font-semibold text-[#DBB42C]" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="button primary full !rounded-none !bg-[#926C15] hover:!bg-[#DBB42C] disabled:opacity-60"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
              {submitting ? 'Updating password…' : 'Update Password'}
            </button>

            <div className="pt-1 text-center">
              <Link
                href="/?signin=1"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6B5E48] hover:text-[#926C15]"
              >
                <ArrowLeft size={13} />
                Back to sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
