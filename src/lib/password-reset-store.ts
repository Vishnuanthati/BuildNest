import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { normalizeEmail } from '@/lib/user-store';

export interface PasswordResetRecord {
  id: string;
  email: string;
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
}

const DATA_ROOT = path.join(process.cwd(), '.data');
const RESET_FILE = path.join(DATA_ROOT, 'password-resets.json');
const RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes

function ensureDir() {
  fs.mkdirSync(DATA_ROOT, { recursive: true });
}

function readResets(): PasswordResetRecord[] {
  ensureDir();
  if (!fs.existsSync(RESET_FILE)) return [];
  try {
    const raw = fs.readFileSync(RESET_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PasswordResetRecord[]) : [];
  } catch {
    return [];
  }
}

function writeResets(records: PasswordResetRecord[]) {
  ensureDir();
  const tmpFile = `${RESET_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(records.slice(0, 500), null, 2), 'utf8');
  fs.renameSync(tmpFile, RESET_FILE);
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function issuePasswordResetToken(
  email: string,
  ttlMs: number = RESET_TTL_MS
): { rawToken: string; expiresAt: string } {
  const normalized = normalizeEmail(email);
  const now = new Date();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(now.getTime() + ttlMs).toISOString();

  // Invalidate any previous unused reset tokens for this email so only the newest link is active
  const existing = readResets().map((rec) =>
    normalizeEmail(rec.email) === normalized && !rec.usedAt
      ? { ...rec, usedAt: now.toISOString() }
      : rec
  );

  existing.unshift({
    id: crypto.randomUUID(),
    email: normalized,
    tokenHash,
    expiresAt,
    usedAt: null,
    createdAt: now.toISOString(),
  });

  writeResets(existing);
  return { rawToken, expiresAt };
}

export function inspectPasswordResetToken(rawToken: string): {
  valid: boolean;
  email?: string;
  reason?: 'missing' | 'invalid' | 'expired' | 'used';
} {
  const trimmed = rawToken.trim();
  if (!trimmed) return { valid: false, reason: 'missing' };

  const targetHash = hashToken(trimmed);
  const record = readResets().find((r) => r.tokenHash === targetHash);
  if (!record) return { valid: false, reason: 'invalid' };
  if (record.usedAt) return { valid: false, reason: 'used' };
  if (new Date(record.expiresAt).getTime() <= Date.now()) {
    return { valid: false, reason: 'expired' };
  }

  return { valid: true, email: record.email };
}

export function consumePasswordResetToken(rawToken: string): {
  valid: boolean;
  email?: string;
  reason?: 'missing' | 'invalid' | 'expired' | 'used';
} {
  const check = inspectPasswordResetToken(rawToken);
  if (!check.valid || !check.email) return check;

  const targetHash = hashToken(rawToken.trim());
  const nowIso = new Date().toISOString();
  const records = readResets().map((r) => {
    if (r.tokenHash === targetHash || normalizeEmail(r.email) === normalizeEmail(check.email!)) {
      return { ...r, usedAt: r.usedAt ?? nowIso };
    }
    return r;
  });

  writeResets(records);
  return { valid: true, email: check.email };
}
