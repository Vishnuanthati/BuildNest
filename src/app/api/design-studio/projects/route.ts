import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth-server';
import { listStudioProjects, upsertStudioProject, type SavedStudioProjectRecord } from '@/lib/project-store';

async function resolveOwnerId(req?: Request): Promise<string> {
  const session = await getSessionUser();
  if (session?.id) return session.id;
  const headerOwner = req?.headers.get('x-buildvista-owner')?.trim();
  if (headerOwner && headerOwner.length <= 120) return headerOwner;
  return 'guest-local';
}

const saveSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().min(1).max(160),
  brief: z.record(z.string(), z.unknown()),
  plan: z.record(z.string(), z.unknown()),
  versions: z.array(z.record(z.string(), z.unknown())).max(30),
  tier: z.enum(['Economy', 'Standard', 'Premium']),
  estimate: z.record(z.string(), z.unknown()),
  timeline: z.record(z.string(), z.unknown()),
  expansion: z.record(z.string(), z.unknown()).nullable().optional(),
});

export async function GET(req: Request) {
  const ownerId = await resolveOwnerId(req);
  const projects = listStudioProjects(ownerId);
  return NextResponse.json({ projects });
}

export async function POST(req: Request) {
  try {
    const parsed = saveSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid project payload.' },
        { status: 400 }
      );
    }

    const ownerId = await resolveOwnerId(req);
    const saved = upsertStudioProject({
      id: parsed.data.id,
      ownerId,
      name: parsed.data.name,
      brief: parsed.data.brief as unknown as SavedStudioProjectRecord['brief'],
      plan: parsed.data.plan as unknown as SavedStudioProjectRecord['plan'],
      versions: parsed.data.versions as unknown as SavedStudioProjectRecord['versions'],
      tier: parsed.data.tier,
      estimate: parsed.data.estimate as unknown as SavedStudioProjectRecord['estimate'],
      timeline: parsed.data.timeline as unknown as SavedStudioProjectRecord['timeline'],
      expansion: (parsed.data.expansion ?? null) as SavedStudioProjectRecord['expansion'],
    });

    return NextResponse.json({ project: saved });
  } catch {
    return NextResponse.json({ error: 'Unable to save design project.' }, { status: 400 });
  }
}
