import { NextResponse } from 'next/server';
import {
  applyPromptPreferencesToBrief,
  generateBuildingPlan,
  projectDesignBriefSchema,
} from '@/lib/design-studio';
import { callGroqJson } from '@/lib/groq-server';

interface AiBriefEnrichment {
  summary?: string;
  aiNotes?: string[];
  colorPreference?: string;
  vastuNotes?: string;
}

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const parsed = projectDesignBriefSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Check your plot dimensions and project inputs.' },
        { status: 400 }
      );
    }

    const enrichedBrief = applyPromptPreferencesToBrief(parsed.data);

    const ai = await callGroqJson<AiBriefEnrichment>({
      system:
        'You are a residential architectural concept advisor. Return strict JSON with keys: summary (1 concise sentence), aiNotes (array of 3 concise architectural notes tailored to plot dimensions, climate, and Vastu/room flow), colorPreference (short palette name), vastuNotes (1 short guidance note). Do not claim regulatory approval or structural safety.',
      user: JSON.stringify({
        projectName: enrichedBrief.projectName,
        location: enrichedBrief.location,
        plotFt: `${enrichedBrief.widthFt} x ${enrichedBrief.lengthFt}`,
        facing: enrichedBrief.facing,
        roadAccessFt: enrichedBrief.roadAccessFt,
        buildingType: enrichedBrief.buildingType,
        floors: enrichedBrief.floors,
        bedrooms: enrichedBrief.bedrooms,
        bathrooms: enrichedBrief.bathrooms,
        naturalPrompt: enrichedBrief.naturalPrompt,
        interiorPreference: enrichedBrief.interiorPreference,
        exteriorPreference: enrichedBrief.exteriorPreference,
        vastuPreference: enrichedBrief.vastuPreference,
        colorPreference: enrichedBrief.colorPreference,
        customRequirements: enrichedBrief.customRequirements,
      }),
    });

    const finalBrief = ai?.colorPreference
      ? { ...enrichedBrief, colorPreference: enrichedBrief.colorPreference || ai.colorPreference }
      : enrichedBrief;

    const plan = generateBuildingPlan(finalBrief, {
      aiNotes: ai?.aiNotes?.length ? ai.aiNotes.slice(0, 4) : undefined,
    });

    if (ai?.summary) {
      plan.summary = ai.summary;
    }
    if (ai?.vastuNotes) {
      plan.style.vastuNotes = ai.vastuNotes;
    }

    return NextResponse.json({
      brief: finalBrief,
      plan,
      aiMode: ai ? 'groq-assisted' : 'deterministic-engine',
    });
  } catch {
    return NextResponse.json(
      { error: 'Could not generate building design. Check your inputs and retry.' },
      { status: 400 }
    );
  }
}
