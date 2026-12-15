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
  createdAt: string;
  updatedAt: string;
}

const DATA_ROOT = path.join(process.cwd(), '.data');
const USERS_FILE = path.join(DATA_ROOT, 'users.json');

function ensureDir() {
  fs.mkdirSync(DATA_ROOT, { recursive: true });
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
  const normalized = email.trim().toLowerCase();
  return readUsers().find((u) => u.email.toLowerCase() === normalized);
}

export function createLocalUser(input: {
  name: string;
  email: string;
  password: string;
}): LocalUserRecord {
  const normalized = input.email.trim().toLowerCase();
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
  const normalized = email.trim().toLowerCase();
  const users = readUsers();
  const idx = users.findIndex((u) => u.email.toLowerCase() === normalized);
  if (idx < 0) return null;
  users[idx] = {
    ...users[idx],
    passwordHash: hashPassword(newPassword),
    updatedAt: new Date().toISOString(),
  };
  writeUsers(users);
  return users[idx];
}

export function upsertGoogleUser(input: { name: string; email: string }): LocalUserRecord {
  const normalized = input.email.trim().toLowerCase();
  const users = readUsers();
  const idx = users.findIndex((u) => u.email.toLowerCase() === normalized);
  const now = new Date().toISOString();
  if (idx >= 0) {
    users[idx] = {
      ...users[idx],
      name: input.name.trim() || users[idx].name,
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
    createdAt: now,
    updatedAt: now,
  };
  users.push(record);
  writeUsers(users);
  return record;
}
