import { NextRequest, NextResponse } from 'next/server';
import { queryDiscoverProperties } from '@/lib/discover-server';
import type { DiscoverFilters } from '@/lib/discover-types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const rawParam = request.nextUrl.searchParams.get('filters');
    let parsedFilters: Partial<DiscoverFilters> = {};

    if (rawParam) {
      try {
        parsedFilters = JSON.parse(rawParam) as Partial<DiscoverFilters>;
      } catch {
        return NextResponse.json({ error: 'Malformed filters JSON query.' }, { status: 400 });
      }
    } else {
      const sp = request.nextUrl.searchParams;
      parsedFilters = {
        query: sp.get('query') ?? undefined,
        purpose: (sp.get('purpose') as DiscoverFilters['purpose']) ?? undefined,
        type: (sp.get('type') as DiscoverFilters['type']) ?? undefined,
        status: (sp.get('status') as DiscoverFilters['status']) ?? undefined,
        minBudget: sp.get('minBudget') ?? undefined,
        maxBudget: sp.get('maxBudget') ?? undefined,
        area: sp.get('area') ?? undefined,
        beds: sp.get('beds') ?? undefined,
        bathrooms: sp.get('bathrooms') ?? undefined,
        floors: sp.get('floors') ?? undefined,
        roadWidth: sp.get('roadWidth') ?? undefined,
        cornerPlot: (sp.get('cornerPlot') as DiscoverFilters['cornerPlot']) ?? undefined,
        verifiedSeller:
          (sp.get('verifiedSeller') as DiscoverFilters['verifiedSeller']) ?? undefined,
        futureExpansion:
          (sp.get('futureExpansion') as DiscoverFilters['futureExpansion']) ?? undefined,
      };
    }

    const res = await queryDiscoverProperties(parsedFilters);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }
    return NextResponse.json(res.data);
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error)?.message || 'Failed to query discover listings.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      filters?: Partial<DiscoverFilters>;
    };
    const res = await queryDiscoverProperties(body?.filters);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }
    return NextResponse.json(res.data);
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error)?.message || 'Failed to apply discover filters.' },
      { status: 500 }
    );
  }
}
