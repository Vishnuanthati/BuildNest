import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  BudgetTier,
  ConstructionEstimate,
  ConstructionTimelineReport,
  ExpansionReport,
  GeneratedBuildingPlan,
  ProjectDesignBrief,
} from '@/lib/design-studio';

export interface SavedStudioProjectRecord {
  id: string;
  ownerId: string;
  name: string;
  brief: ProjectDesignBrief;
  plan: GeneratedBuildingPlan;
  versions: GeneratedBuildingPlan[];
  tier: BudgetTier;
  estimate: ConstructionEstimate;
  timeline: ConstructionTimelineReport;
  expansion?: ExpansionReport | null;
  createdAt: string;
  updatedAt: string;
}

export interface SavedComparisonState {
  ownerId: string;
  category: 'plot' | 'villa';
  plotIds: string[];
  villaIds: string[];
  savedSnapshots: Array<{
    id: string;
    name: string;
    category: 'plot' | 'villa';
    propertyIds: string[];
    createdAt: string;
  }>;
  updatedAt: string;
}

const DATA_ROOT = path.join(process.cwd(), '.data');
const PROJECTS_FILE = path.join(DATA_ROOT, 'studio-projects.json');
const COMPARISONS_FILE = path.join(DATA_ROOT, 'comparisons.json');

function ensureDir() {
  fs.mkdirSync(DATA_ROOT, { recursive: true });
}

function readJson<T>(filePath: string, fallback: T): T {
  ensureDir();
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function writeJson(filePath: string, data: unknown) {
  ensureDir();
  const tmp = `${filePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

export function listStudioProjects(ownerId?: string): SavedStudioProjectRecord[] {
  const all = readJson<SavedStudioProjectRecord[]>(PROJECTS_FILE, []);
  if (!ownerId) return all;
  return all.filter((p) => p.ownerId === ownerId);
}

export function upsertStudioProject(record: Omit<SavedStudioProjectRecord, 'createdAt' | 'updatedAt'>): SavedStudioProjectRecord {
  const all = readJson<SavedStudioProjectRecord[]>(PROJECTS_FILE, []);
  const now = new Date().toISOString();
  const idx = all.findIndex((p) => p.id === record.id && p.ownerId === record.ownerId);
  if (idx >= 0) {
    const updated: SavedStudioProjectRecord = {
      ...all[idx],
      ...record,
      updatedAt: now,
    };
    all[idx] = updated;
    writeJson(PROJECTS_FILE, all);
    return updated;
  }
  const created: SavedStudioProjectRecord = {
    ...record,
    id: record.id || crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  all.unshift(created);
  writeJson(PROJECTS_FILE, all);
  return created;
}

export function getComparisonState(ownerId: string): SavedComparisonState {
  const all = readJson<Record<string, SavedComparisonState>>(COMPARISONS_FILE, {});
  return (
    all[ownerId] ?? {
      ownerId,
      category: 'plot',
      plotIds: [],
      villaIds: [],
      savedSnapshots: [],
      updatedAt: new Date().toISOString(),
    }
  );
}

export function saveComparisonState(state: SavedComparisonState): SavedComparisonState {
  const all = readJson<Record<string, SavedComparisonState>>(COMPARISONS_FILE, {});
  const next: SavedComparisonState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  all[state.ownerId] = next;
  writeJson(COMPARISONS_FILE, all);
  return next;
}
