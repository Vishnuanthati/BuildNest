import { NextResponse } from 'next/server';
import { z } from 'zod';
import { applyNaturalLanguageEdit, type GeneratedBuildingPlan } from '@/lib/design-studio';
import { callGroqJson } from '@/lib/groq-server';

const editRequestSchema = z.object({
  command: z.string().trim().min(2, 'Enter a design edit instruction.').max(600),
  plan: z.record(z.string(), z.unknown()),
});

export async function POST(req: Request) {
  try {
    const parsed = editRequestSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid edit request.' },
        { status: 400 }
      );
    }

    const basePlan = parsed.data.plan as unknown as GeneratedBuildingPlan;
    const { plan, changes } = applyNaturalLanguageEdit(basePlan, parsed.data.command);

    const ai = await callGroqJson<{ note?: string }>({
      system:
        'Summarize an architectural design customization in 1 crisp factual sentence. Return JSON {"note": "..."}.',
      user: `Command: "${parsed.data.command}". Applied changes: ${changes.join('; ')}`,
    });

    if (ai?.note) {
      plan.aiNotes = [ai.note, ...plan.aiNotes.slice(0, 3)];
    }

    return NextResponse.json({ plan, changes });
  } catch {
    return NextResponse.json({ error: 'Unable to apply design edit.' }, { status: 400 });
  }
}
