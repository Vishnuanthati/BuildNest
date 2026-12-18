import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-server';
import {
  deleteBuildingProject,
  listBuildingProjects,
  upsertBuildingProject,
  type BuildingProjectRecord,
} from '@/lib/building-projects-store';

export async function GET() {
  const session = await getSessionUser();
  if (!session?.id) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  const projects = listBuildingProjects(session.id);
  return NextResponse.json({ projects });
}

export async function POST(req: Request) {
  const session = await getSessionUser();
  if (!session?.id) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<BuildingProjectRecord>;
    if (!body || !body.name || !body.site || !body.design || !body.result || !body.rule_version) {
      return NextResponse.json({ error: 'Missing required project fields.' }, { status: 400 });
    }
    const saved = upsertBuildingProject(session.id, {
      id: body.id || crypto.randomUUID(),
      owner_id: session.id,
      name: String(body.name).slice(0, 200),
      site: body.site,
      design: body.design,
      result: body.result,
      rule_version: String(body.rule_version),
      schedule: body.schedule,
      studio_config: body.studio_config,
      interior_config: body.interior_config,
      budget_estimate: body.budget_estimate,
      timeline_estimate: body.timeline_estimate,
    });
    return NextResponse.json({ project: saved });
  } catch {
    return NextResponse.json({ error: 'Unable to save project.' }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const session = await getSessionUser();
  if (!session?.id) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  const url = new URL(req.url);
  const id = url.searchParams.get('id')?.trim();
  if (!id) {
    return NextResponse.json({ error: 'Project id is required.' }, { status: 400 });
  }
  const deleted = deleteBuildingProject(session.id, id);
  return NextResponse.json({ ok: deleted });
}
