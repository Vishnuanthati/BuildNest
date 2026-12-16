import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'bv_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'buyer' | 'seller' | 'admin';
  exp: number;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const SECRET_FILE = path.join(DATA_DIR, '.session-secret');

function getSessionSecret(): string {
  if (process.env.AUTH_SESSION_SECRET) {
    return process.env.AUTH_SESSION_SECRET;
  }
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(SECRET_FILE)) {
      const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto
      .createHash('sha256')
      .update(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'buildvista-local-session-secret')
      .digest('hex');
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexHash] = parts;
  const expectedBuf = Buffer.from(hexHash, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

// Pre-computed scrypt hash for default local admin credentials when env vars are not provided.
// Override in production via BUILDVISTA_ADMIN_EMAIL and BUILDVISTA_ADMIN_PASSWORD (or BUILDVISTA_ADMIN_PASSWORD_HASH).
const DEFAULT_ADMIN_EMAIL = 'admin@buildvista.in';
const DEFAULT_ADMIN_HASH = hashPassword('BuildVista@Admin2026');

export function verifyAdminCredentials(email: string, password: string): {
  valid: boolean;
  adminEmail: string;
  adminName: string;
} {
  const configuredEmail = (
    process.env.BUILDVISTA_ADMIN_EMAIL ||
    process.env.ADMIN_EMAIL ||
    DEFAULT_ADMIN_EMAIL
  )
    .trim()
    .toLowerCase();
  const normalizedInput = email.trim().toLowerCase();

  if (normalizedInput !== configuredEmail) {
    return { valid: false, adminEmail: configuredEmail, adminName: 'BuildVista Admin' };
  }

  const envHash = process.env.BUILDVISTA_ADMIN_PASSWORD_HASH;
  if (envHash) {
    return {
      valid: verifyPassword(password, envHash),
      adminEmail: configuredEmail,
      adminName: 'BuildVista Admin',
    };
  }

  const envPassword = process.env.BUILDVISTA_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;
  if (envPassword) {
    const a = Buffer.from(password, 'utf8');
    const b = Buffer.from(envPassword, 'utf8');
    const match = a.length === b.length && crypto.timingSafeEqual(a, b);
    return { valid: match, adminEmail: configuredEmail, adminName: 'BuildVista Admin' };
  }

  return {
    valid: verifyPassword(password, DEFAULT_ADMIN_HASH),
    adminEmail: configuredEmail,
    adminName: 'BuildVista Admin',
  };
}

export function signSessionToken(payload: Omit<SessionUser, 'exp'>): string {
  const session: SessionUser = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionUser;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (parsed.role !== 'buyer' && parsed.role !== 'seller' && parsed.role !== 'admin') return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getSessionCookieOptions(req: Request) {
  const origin = getAppOrigin(req);
  const isHttps = origin.startsWith('https://');
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttps,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function getAppOrigin(req: Request): string {
  const configuredSite = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    process.env.APP_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const hostHeader = req.headers.get('host')?.trim();

  if (configuredSite) {
    try {
      const parsed = new URL(configuredSite);
      // Ignore localhost override in configuredSite if an actual non-local host header is serving production traffic
      const reqHost = forwardedHost || hostHeader || '';
      const isReqLocal =
        !reqHost || reqHost.startsWith('localhost') || reqHost.startsWith('127.0.0.1');
      const isCfgLocal =
        parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
      if (!isCfgLocal || isReqLocal) {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed env URL
    }
  }

  if (forwardedHost) {
    const proto = forwardedProto || (req.url.startsWith('https://') ? 'https' : 'http');
    return `${proto}://${forwardedHost}`;
  }

  if (hostHeader) {
    const proto =
      forwardedProto ||
      (req.url.startsWith('https://') && !hostHeader.startsWith('localhost') && !hostHeader.startsWith('127.0.0.1')
        ? 'https'
        : 'http');
    return `${proto}://${hostHeader}`;
  }

  return new URL(req.url).origin;
}

export function validatePasswordStrength(password: string): {
  valid: boolean;
  error?: string;
} {
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
    return {
      valid: false,
      error: 'Password must include both uppercase and lowercase letters.',
    };
  }
  if (!/[0-9!@#$%^&*(),.?":{}|<>_\-+=]/.test(password)) {
    return {
      valid: false,
      error: 'Password must include at least one number or special character.',
    };
  }
  return { valid: true };
}
