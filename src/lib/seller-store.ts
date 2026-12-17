import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type SellerDocKey = 'aadhaar' | 'pan' | 'buildingPermit' | 'encumbrance';
export type SellerRegistrationStatus = 'Pending' | 'Accepted' | 'Declined';

export const SELLER_DOC_LABELS: Record<SellerDocKey, string> = {
  aadhaar: 'Aadhaar Card',
  pan: 'PAN Card',
  buildingPermit: 'Building Permit Document',
  encumbrance: 'Statement of Encumbrance on Property',
};

export interface StoredSellerDocument {
  key: SellerDocKey;
  label: string;
  originalName: string;
  storedFilename: string;
  mimeType: string;
  size: number;
}

export interface EmailNotificationMeta {
  status: 'sent' | 'logged-local-outbox' | 'failed';
  provider: string;
  subject: string;
  sentAt: string;
  error?: string;
}

export interface SellerRegistrationRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  passwordHash: string;
  location: string;
  documents: Record<SellerDocKey, StoredSellerDocument>;
  status: SellerRegistrationStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  emailNotification?: EmailNotificationMeta;
}

export interface AdminSellerRegistrationDTO {
  id: string;
  name: string;
  phone: string;
  email: string;
  location: string;
  status: SellerRegistrationStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  emailNotification?: EmailNotificationMeta;
  documents: Record<
    SellerDocKey,
    {
      key: SellerDocKey;
      label: string;
      originalName: string;
      mimeType: string;
      size: number;
      viewUrl: string;
    }
  >;
}

const DATA_ROOT = path.join(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_ROOT, 'seller-registrations.json');
const DOCS_ROOT = path.join(DATA_ROOT, 'documents');

function ensureDirs() {
  fs.mkdirSync(DATA_ROOT, { recursive: true });
  fs.mkdirSync(DOCS_ROOT, { recursive: true });
}

function readAllRaw(): SellerRegistrationRecord[] {
  ensureDirs();
  if (!fs.existsSync(STORE_FILE)) return [];
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SellerRegistrationRecord[]) : [];
  } catch {
    return [];
  }
}

function writeAllRaw(records: SellerRegistrationRecord[]) {
  ensureDirs();
  const tmpFile = `${STORE_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(records, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

export function toAdminRegistrationDTO(
  record: SellerRegistrationRecord
): AdminSellerRegistrationDTO {
  const docs = {} as AdminSellerRegistrationDTO['documents'];
  (Object.keys(SELLER_DOC_LABELS) as SellerDocKey[]).forEach((key) => {
    const doc = record.documents[key];
    docs[key] = {
      key,
      label: doc.label,
      originalName: doc.originalName,
      mimeType: doc.mimeType,
      size: doc.size,
      viewUrl: `/api/admin/documents/${encodeURIComponent(record.id)}/${key}`,
    };
  });

  return {
    id: record.id,
    name: record.name,
    phone: record.phone,
    email: record.email,
    location: record.location,
    status: record.status,
    createdAt: record.createdAt,
    reviewedAt: record.reviewedAt,
    reviewedBy: record.reviewedBy,
    emailNotification: record.emailNotification,
    documents: docs,
  };
}

export function listSellerRegistrations(): AdminSellerRegistrationDTO[] {
  return readAllRaw()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map(toAdminRegistrationDTO);
}

export function findSellerByEmail(email: string): SellerRegistrationRecord | undefined {
  const normalized = email.trim().toLowerCase();
  return readAllRaw().find((r) => r.email.toLowerCase() === normalized);
}

export function findSellerById(id: string): SellerRegistrationRecord | undefined {
  return readAllRaw().find((r) => r.id === id);
}

export async function createSellerRegistration(input: {
  name: string;
  phone: string;
  email: string;
  passwordHash: string;
  location: string;
  files: Record<SellerDocKey, File>;
}): Promise<AdminSellerRegistrationDTO> {
  const records = readAllRaw();
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = records.find((r) => r.email.toLowerCase() === normalizedEmail);
  if (existing) {
    if (existing.status === 'Pending') {
      throw new Error('A registration request with this email is already pending admin review.');
    }
    if (existing.status === 'Accepted') {
      throw new Error('A seller account with this email is already active. Please sign in.');
    }
    throw new Error('A registration request with this email already exists.');
  }

  const id = crypto.randomUUID();
  const sellerDocDir = path.join(DOCS_ROOT, id);
  fs.mkdirSync(sellerDocDir, { recursive: true });

  const documents = {} as Record<SellerDocKey, StoredSellerDocument>;
  const extFromMime: Record<string, string> = {
    'application/pdf': 'pdf',
    'image/png': 'png',
    'image/jpeg': 'jpg',
  };

  for (const key of Object.keys(SELLER_DOC_LABELS) as SellerDocKey[]) {
    const file = input.files[key];
    const ext = extFromMime[file.type] || 'bin';
    const storedFilename = `${key}-${crypto.randomUUID()}.${ext}`;
    const dest = path.join(sellerDocDir, storedFilename);
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(dest, buffer);

    documents[key] = {
      key,
      label: SELLER_DOC_LABELS[key],
      originalName: file.name.replace(/[^\w.\-() ]+/g, '_').slice(0, 120),
      storedFilename,
      mimeType: file.type,
      size: file.size,
    };
  }

  const record: SellerRegistrationRecord = {
    id,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: normalizedEmail,
    passwordHash: input.passwordHash,
    location: input.location.trim(),
    documents,
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };

  records.unshift(record);
  writeAllRaw(records);
  return toAdminRegistrationDTO(record);
}

export function reviewSellerRegistration(
  id: string,
  decision: 'Accepted' | 'Declined',
  reviewedBy: string,
  emailNotification: EmailNotificationMeta
): AdminSellerRegistrationDTO {
  const records = readAllRaw();
  const idx = records.findIndex((r) => r.id === id);
  if (idx === -1) {
    throw new Error('Seller registration request not found.');
  }
  const current = records[idx];
  if (current.status !== 'Pending') {
    throw new Error(`Registration request has already been ${current.status.toLowerCase()}.`);
  }

  const updated: SellerRegistrationRecord = {
    ...current,
    status: decision,
    reviewedAt: new Date().toISOString(),
    reviewedBy,
    emailNotification,
  };
  records[idx] = updated;
  writeAllRaw(records);
  return toAdminRegistrationDTO(updated);
}

export function readSellerDocument(
  id: string,
  docKey: SellerDocKey
): { buffer: Buffer; mimeType: string; originalName: string } | null {
  const record = findSellerById(id);
  if (!record) return null;
  const meta = record.documents[docKey];
  if (!meta) return null;

  const expectedDir = path.resolve(DOCS_ROOT, record.id);
  const filePath = path.resolve(expectedDir, meta.storedFilename);
  if (!filePath.startsWith(expectedDir + path.sep)) return null;
  if (!fs.existsSync(filePath)) return null;

  return {
    buffer: fs.readFileSync(filePath),
    mimeType: meta.mimeType,
    originalName: meta.originalName,
  };
}

export function updateSellerPassword(
  email: string,
  newPasswordHash: string
): SellerRegistrationRecord | null {
  const normalized = email.trim().toLowerCase();
  const records = readAllRaw();
  const idx = records.findIndex((r) => r.email.trim().toLowerCase() === normalized);
  if (idx < 0) return null;

  records[idx] = {
    ...records[idx],
    passwordHash: newPasswordHash,
  };
  writeAllRaw(records);
  return records[idx];
}
