import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Design, Feasibility, ScheduleInput, Site } from '@/lib/engine';
import type { RoomInteriorConfig } from '@/lib/interior-catalog';
import type { StudioConfig } from '@/lib/studio-architect';

export interface BuildingProjectRecord {
  id: string;
  owner_id?: string;
  name: string;
  site: Site;
  design: Design;
  result: Feasibility;
  rule_version: string;
  schedule?: ScheduleInput & { __studioMeta?: unknown };
  studio_config?: StudioConfig;
  interior_config?: Record<string, RoomInteriorConfig>;
  budget_estimate?: unknown;
  timeline_estimate?: unknown;
  created_at?: string;
  updated_at?: string;
}

const DATA_ROOT = path.join(process.cwd(), '.data');
const PROJECTS_FILE = path.join(DATA_ROOT, 'building-projects.json');

function ensureDir() {
  fs.mkdirSync(DATA_ROOT, { recursive: true });
}

function readAll(): BuildingProjectRecord[] {
  ensureDir();
  if (!fs.existsSync(PROJECTS_FILE)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(PROJECTS_FILE, 'utf8'));
    return Array.isArray(parsed) ? (parsed as BuildingProjectRecord[]) : [];
  } catch {
    return [];
  }
}

function writeAll(records: BuildingProjectRecord[]) {
  ensureDir();
  const tmp = `${PROJECTS_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(records, null, 2), 'utf8');
  fs.renameSync(tmp, PROJECTS_FILE);
}

export function listBuildingProjects(ownerId: string): BuildingProjectRecord[] {
  return readAll().filter((p) => p.owner_id === ownerId);
}

export function upsertBuildingProject(
  ownerId: string,
  record: BuildingProjectRecord
): BuildingProjectRecord {
  const all = readAll();
  const now = new Date().toISOString();
  const idx = all.findIndex((p) => p.id === record.id && p.owner_id === ownerId);
  if (idx >= 0) {
    const updated: BuildingProjectRecord = {
      ...all[idx],
      ...record,
      owner_id: ownerId,
      updated_at: now,
    };
    all[idx] = updated;
    writeAll(all);
    return updated;
  }
  const created: BuildingProjectRecord = {
    ...record,
    id: record.id || crypto.randomUUID(),
    owner_id: ownerId,
    created_at: record.created_at || now,
    updated_at: now,
  };
  all.unshift(created);
  writeAll(all);
  return created;
}

export function deleteBuildingProject(ownerId: string, projectId: string): boolean {
  const all = readAll();
  const next = all.filter((p) => !(p.id === projectId && p.owner_id === ownerId));
  if (next.length === all.length) return false;
  writeAll(next);
  return true;
}
