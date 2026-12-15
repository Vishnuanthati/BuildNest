import { NextResponse } from 'next/server';
import { z } from 'zod';
import { listings, type Listing } from '@/lib/data';
import { callGroqJson } from '@/lib/groq-server';

const recommendSchema = z.object({
  propertyIds: z.array(z.string()).min(1).max(20),
  budgetMaxInr: z.number().nonnegative().optional(),
  priority: z.enum(['balanced', 'budget', 'connectivity', 'amenities', 'investment']).default('balanced'),
  preferredLocation: z.string().max(150).optional(),
});

export interface PropertyRecommendationScore {
  id: string;
  name: string;
  matchScore: number;
  valueScore: number;
  connectivityScore: number;
  amenityScore: number;
  investmentSignal: 'High' | 'Moderate' | 'Steady';
}

export async function POST(req: Request) {
  try {
    const parsed = recommendSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Select properties to analyze.' }, { status: 400 });
    }

    const selected = parsed.data.propertyIds
      .map((id) => listings.find((l) => l.id === id))
      .filter((l): l is Listing => Boolean(l));

    if (!selected.length) {
      return NextResponse.json({ error: 'No matching properties found.' }, { status: 400 });
    }

    const prices = selected.map((p) => p.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const unitPrices = selected.map((p) => p.price / Math.max(1, p.builtUpArea ?? p.area));
    const minUnit = Math.min(...unitPrices);
    const maxUnit = Math.max(...unitPrices);

    const scores: PropertyRecommendationScore[] = selected.map((p) => {
      const unit = p.price / Math.max(1, p.builtUpArea ?? p.area);
      const budgetRatio =
        maxPrice === minPrice ? 100 : Math.round(100 - ((p.price - minPrice) / (maxPrice - minPrice)) * 38);
      const valueRatio =
        maxUnit === minUnit ? 92 : Math.round(98 - ((unit - minUnit) / (maxUnit - minUnit)) * 34);
      const conn = p.connectivityScore ?? 75;
      const amenCount = (p.amenities?.length ?? 2) + (p.swimmingPool && p.swimmingPool !== 'Not Available' ? 1 : 0);
      const amenScore = Math.min(98, 62 + amenCount * 7);

      const budgetPenalty =
        parsed.data.budgetMaxInr && parsed.data.budgetMaxInr > 0 && p.price > parsed.data.budgetMaxInr ? 14 : 0;
      const locBonus =
        parsed.data.preferredLocation &&
        `${p.locality} ${p.district}`.toLowerCase().includes(parsed.data.preferredLocation.toLowerCase())
          ? 7
          : 0;

      const weights =
        parsed.data.priority === 'budget'
          ? { b: 0.45, v: 0.25, c: 0.15, a: 0.15 }
          : parsed.data.priority === 'connectivity'
          ? { b: 0.15, v: 0.15, c: 0.5, a: 0.2 }
          : parsed.data.priority === 'amenities'
          ? { b: 0.15, v: 0.15, c: 0.25, a: 0.45 }
          : parsed.data.priority === 'investment'
          ? { b: 0.2, v: 0.35, c: 0.3, a: 0.15 }
          : { b: 0.25, v: 0.28, c: 0.27, a: 0.2 };

      const rawScore = Math.round(
        budgetRatio * weights.b + valueRatio * weights.v + conn * weights.c + amenScore * weights.a - budgetPenalty + locBonus
      );
      const matchScore = Math.max(45, Math.min(98, rawScore));

      return {
        id: p.id,
        name: p.name,
        matchScore,
        valueScore: valueRatio,
        connectivityScore: conn,
        amenityScore: amenScore,
        investmentSignal: conn >= 85 ? 'High' : conn >= 75 ? 'Moderate' : 'Steady',
      };
    });

    const bestBudget = [...selected].sort((a, b) => a.price - b.price)[0];
    const bestConnectivity = [...selected].sort(
      (a, b) => (b.connectivityScore ?? 0) - (a.connectivityScore ?? 0)
    )[0];
    const bestAmenities = [...scores].sort((a, b) => b.amenityScore - a.amenityScore)[0];
    const bestValue = [...scores].sort((a, b) => b.valueScore - a.valueScore)[0];
    const topMatch = [...scores].sort((a, b) => b.matchScore - a.matchScore)[0];

    const ai = await callGroqJson<{ explanation?: string }>({
      system:
        'Provide a concise 2-sentence comparison recommendation explaining why the top-scoring property leads on connectivity, value, and suitability. Explicitly avoid guaranteeing future appreciation or investment returns. Return JSON {"explanation": "..."}.',
      user: JSON.stringify({
        priority: parsed.data.priority,
        topMatch,
        bestBudget: bestBudget.name,
        bestConnectivity: bestConnectivity.name,
      }),
    });

    return NextResponse.json({
      scores,
      bestBudgetId: bestBudget.id,
      bestBudgetName: bestBudget.name,
      bestConnectivityId: bestConnectivity.id,
      bestConnectivityName: bestConnectivity.name,
      bestAmenitiesId: bestAmenities.id,
      bestAmenitiesName: bestAmenities.name,
      bestValueId: bestValue.id,
      bestValueName: bestValue.name,
      recommendedId: topMatch.id,
      recommendedName: topMatch.name,
      explanation:
        ai?.explanation ||
        `${topMatch.name} leads with a ${topMatch.matchScore}% match score based on balanced pricing, ${topMatch.connectivityScore}/100 connectivity, and available features. Indicative comparison only; future appreciation or returns are not guaranteed.`,
      disclaimer:
        'Indicative AI scoring based on listed sample attributes and selected preferences. Does not constitute investment advice or guarantee future appreciation.',
    });
  } catch {
    return NextResponse.json({ error: 'Unable to compute recommendations.' }, { status: 400 });
  }
}
