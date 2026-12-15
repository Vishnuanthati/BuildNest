import { NextResponse } from 'next/server';
import { z } from 'zod';
import { listings, type Listing } from '@/lib/data';

const routesSchema = z.object({
  propertyIds: z.array(z.string()).min(1).max(20),
  originLabel: z.string().max(200).optional(),
  originLat: z.number().min(-90).max(90).optional(),
  originLng: z.number().min(-180).max(180).optional(),
});

const TELANGANA_HUBS: Array<{ match: RegExp; label: string; lat: number; lng: number }> = [
  { match: /hitec|madhapur|mindspace/i, label: 'HITEC City, Hyderabad', lat: 17.4435, lng: 78.3772 },
  { match: /gachibowli|wipro|financial/i, label: 'Gachibowli, Hyderabad', lat: 17.4401, lng: 78.3489 },
  { match: /banjara/i, label: 'Banjara Hills, Hyderabad', lat: 17.4156, lng: 78.4347 },
  { match: /jubilee/i, label: 'Jubilee Hills, Hyderabad', lat: 17.4326, lng: 78.4071 },
  { match: /secunderabad|parade/i, label: 'Secunderabad', lat: 17.4399, lng: 78.4983 },
  { match: /kukatpally|miyapur/i, label: 'Kukatpally / Miyapur', lat: 17.4948, lng: 78.3996 },
  { match: /lb nagar|uppal/i, label: 'LB Nagar, Hyderabad', lat: 17.3457, lng: 78.5522 },
  { match: /shamshabad|airport|rgia/i, label: 'RGIA Airport, Shamshabad', lat: 17.2403, lng: 78.4294 },
  { match: /warangal|hanumakonda/i, label: 'Hanamkonda, Warangal', lat: 18.0005, lng: 79.5588 },
  { match: /karimnagar/i, label: 'Karimnagar Town', lat: 18.4386, lng: 79.1288 },
  { match: /kokapet|narsingi/i, label: 'Kokapet / Narsingi', lat: 17.3911, lng: 78.3341 },
  { match: /charminar|hyderabad/i, label: 'Central Hyderabad', lat: 17.385, lng: 78.4867 },
];

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function resolveOrigin(
  originLabel?: string,
  originLat?: number,
  originLng?: number
): Promise<{ label: string; lat: number; lng: number; source: string }> {
  if (typeof originLat === 'number' && typeof originLng === 'number') {
    return {
      label: originLabel || `${originLat.toFixed(4)}, ${originLng.toFixed(4)}`,
      lat: originLat,
      lng: originLng,
      source: 'device-gps',
    };
  }

  const query = (originLabel || '').trim();
  if (query) {
    const hub = TELANGANA_HUBS.find((h) => h.match.test(query));
    if (hub) return { ...hub, source: 'telangana-hub' };

    const token = process.env.MAPBOX_ACCESS_TOKEN?.trim();
    if (token) {
      try {
        const url = new URL(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json`
        );
        url.searchParams.set('access_token', token);
        url.searchParams.set('country', 'in');
        url.searchParams.set('bbox', '77.2,15.7,81.4,19.95');
        url.searchParams.set('limit', '1');
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (res.ok) {
          const json = (await res.json()) as {
            features?: Array<{ place_name: string; center: [number, number] }>;
          };
          const f = json.features?.[0];
          if (f) {
            return { label: f.place_name, lat: f.center[1], lng: f.center[0], source: 'mapbox' };
          }
        }
      } catch {}
    }
  }

  return { label: 'HITEC City, Hyderabad (default origin)', lat: 17.4435, lng: 78.3772, source: 'default-hub' };
}

export async function POST(req: Request) {
  try {
    const parsed = routesSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid route comparison request.' }, { status: 400 });
    }

    const origin = await resolveOrigin(
      parsed.data.originLabel,
      parsed.data.originLat,
      parsed.data.originLng
    );

    const selected = parsed.data.propertyIds
      .map((id) => listings.find((l) => l.id === id))
      .filter((l): l is Listing => Boolean(l));

    const routes = selected.map((p) => {
      const coords = p.coordinates ?? { lat: 17.385, lng: 78.4867 };
      const straightKm = haversineKm(origin.lat, origin.lng, coords.lat, coords.lng);
      const roadKm = Number(Math.max(1.2, straightKm * 1.28).toFixed(1));
      const avgSpeedKmh = roadKm > 45 ? 58 : roadKm > 15 ? 36 : 26;
      const estimatedMinutes = Math.max(6, Math.round((roadKm / avgSpeedKmh) * 60));
      const altRoadKm = Number((roadKm * 1.14).toFixed(1));
      const altMinutes = Math.round(estimatedMinutes * 1.16);

      return {
        propertyId: p.id,
        name: p.name,
        locality: `${p.locality}, ${p.district}`,
        coordinates: coords,
        distanceKm: roadKm,
        estimatedMinutes,
        primaryRouteSummary:
          roadKm > 45
            ? `Via NH / Outer Ring Expressway (${roadKm} km · ~${estimatedMinutes} min)`
            : `Via Outer Ring Road / Arterial Corridor (${roadKm} km · ~${estimatedMinutes} min)`,
        alternativeRouteSummary: `Alternate arterial route (${altRoadKm} km · ~${altMinutes} min)`,
        roadConnectivity: p.roadConnectivity || 'Not Available',
        nearby: p.nearby || {},
        connectivityScore: p.connectivityScore ?? 75,
      };
    });

    return NextResponse.json({
      origin,
      routes,
      note: 'Estimated driving distances & travel times use corridor road factors; live traffic varies by time of day.',
    });
  } catch {
    return NextResponse.json({ error: 'Unable to calculate comparison routes.' }, { status: 400 });
  }
}
