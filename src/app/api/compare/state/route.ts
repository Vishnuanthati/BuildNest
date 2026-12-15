import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth-server';
import { getComparisonState, saveComparisonState } from '@/lib/project-store';

async function resolveOwnerId(req?: Request): Promise<string> {
  const session = await getSessionUser();
  if (session?.id) return session.id;
  const headerOwner = req?.headers.get('x-buildvista-owner')?.trim();
  if (headerOwner && headerOwner.length <= 120) return headerOwner;
  return 'guest-local';
}

const stateSchema = z.object({
  category: z.enum(['plot', 'villa']),
  plotIds: z.array(z.string()).max(20),
  villaIds: z.array(z.string()).max(20),
  savedSnapshots: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().max(120),
        category: z.enum(['plot', 'villa']),
        propertyIds: z.array(z.string()).max(20),
        createdAt: z.string(),
      })
    )
    .max(20),
});

export async function GET(req: Request) {
  const ownerId = await resolveOwnerId(req);
  return NextResponse.json({ state: getComparisonState(ownerId) });
}

export async function POST(req: Request) {
  try {
    const parsed = stateSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid comparison state.' }, { status: 400 });
    }
    const ownerId = await resolveOwnerId(req);
    const saved = saveComparisonState({
      ownerId,
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json({ state: saved });
  } catch {
    return NextResponse.json({ error: 'Unable to save comparison state.' }, { status: 400 });
  }
}
