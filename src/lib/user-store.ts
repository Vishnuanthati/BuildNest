import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { hashPassword, verifyPassword } from '@/lib/auth-server';

export interface LocalUserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  provider: 'local' | 'google';
  googleSub?: string;
  emailVerified?: boolean;
  passwordUpdatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

const DATA_ROOT = path.join(process.cwd(), '.data');
const USERS_FILE = path.join(DATA_ROOT, 'users.json');

function ensureDir() {
  fs.mkdirSync(DATA_ROOT, { recursive: true });
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function readUsers(): LocalUserRecord[] {
  ensureDir();
  if (!fs.existsSync(USERS_FILE)) return [];
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalUserRecord[]) : [];
  } catch {
    return [];
  }
}

function writeUsers(records: LocalUserRecord[]) {
  ensureDir();
  const tmpFile = `${USERS_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(records, null, 2), 'utf8');
  fs.renameSync(tmpFile, USERS_FILE);
}

export function findUserByEmail(email: string): LocalUserRecord | undefined {
  const normalized = normalizeEmail(email);
  return readUsers().find((u) => normalizeEmail(u.email) === normalized);
}

export function createLocalUser(input: {
  name: string;
  email: string;
  password: string;
}): LocalUserRecord {
  const normalized = normalizeEmail(input.email);
  const existing = findUserByEmail(normalized);
  if (existing) {
    throw new Error('An account with this email already exists. Please sign in instead.');
  }
  const now = new Date().toISOString();
  const record: LocalUserRecord = {
    id: `user-${crypto.randomUUID()}`,
    name: input.name.trim(),
    email: normalized,
    passwordHash: hashPassword(input.password),
    provider: 'local',
    emailVerified: true,
    passwordUpdatedAt: now,
    createdAt: now,
    updatedAt: now,
  };
  const users = readUsers();
  users.push(record);
  writeUsers(users);
  return record;
}

export function verifyLocalUserCredentials(
  email: string,
  password: string
): LocalUserRecord | null {
  const user = findUserByEmail(email);
  if (!user || !user.passwordHash) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return user;
}

export function updateLocalUserPassword(email: string, newPassword: string): LocalUserRecord | null {
  const normalized = normalizeEmail(email);
  const users = readUsers();
  const idx = users.findIndex((u) => normalizeEmail(u.email) === normalized);
  const now = new Date().toISOString();
  if (idx < 0) return null;
  users[idx] = {
    ...users[idx],
    passwordHash: hashPassword(newPassword),
    passwordUpdatedAt: now,
    updatedAt: now,
  };
  writeUsers(users);
  return users[idx];
}

/**
 * Safely provisions or signs in a Google user without creating duplicate rows or
 * linking unverified / mismatched Google identities onto existing accounts.
 */
export function upsertGoogleUser(input: {
  name: string;
  email: string;
  googleSub?: string;
  emailVerified?: boolean;
}): LocalUserRecord {
  if (input.emailVerified === false) {
    throw new Error('Google account email is not verified. Verify your email with Google first.');
  }

  const normalized = normalizeEmail(input.email);
  const users = readUsers();
  const idx = users.findIndex((u) => normalizeEmail(u.email) === normalized);
  const now = new Date().toISOString();

  if (idx >= 0) {
    const existing = users[idx];
    if (existing.googleSub && input.googleSub && existing.googleSub !== input.googleSub) {
      throw new Error('Account identity mismatch detected for this email address.');
    }
    users[idx] = {
      ...existing,
      email: normalized,
      name: existing.name || input.name.trim() || normalized.split('@')[0] || 'User',
      googleSub: existing.googleSub ?? input.googleSub,
      emailVerified: true,
      updatedAt: now,
    };
    writeUsers(users);
    return users[idx];
  }

  const record: LocalUserRecord = {
    id: `google-${crypto.randomUUID()}`,
    name: input.name.trim() || normalized.split('@')[0] || 'User',
    email: normalized,
    passwordHash: '',
    provider: 'google',
    googleSub: input.googleSub,
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  };
  users.push(record);
  writeUsers(users);
  return record;
}

export function syncPasswordAccountFromAuth(input: {
  id?: string;
  name: string;
  email: string;
  password: string;
}): LocalUserRecord {
  const normalized = normalizeEmail(input.email);
  const users = readUsers();
  const idx = users.findIndex((u) => normalizeEmail(u.email) === normalized);
  const now = new Date().toISOString();
  const hashed = hashPassword(input.password);

  if (idx >= 0) {
    users[idx] = {
      ...users[idx],
      email: normalized,
      name: users[idx].name || input.name.trim(),
      passwordHash: hashed,
      emailVerified: true,
      passwordUpdatedAt: now,
      updatedAt: now,
    };
    writeUsers(users);
    return users[idx];
  }

  const record: LocalUserRecord = {
    id: input.id || `user-${crypto.randomUUID()}`,
    name: input.name.trim() || normalized.split('@')[0] || 'User',
    email: normalized,
    passwordHash: hashed,
    provider: 'local',
    emailVerified: true,
    passwordUpdatedAt: now,
    createdAt: now,
    updatedAt: now,
  };
  users.push(record);
  writeUsers(users);
  return record;
}
