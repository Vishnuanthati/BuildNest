import { NextResponse } from 'next/server';
import { callGroqJson } from '@/lib/groq-server';

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

interface VisionAnalysis {
  terrain?: string;
  roadEdge?: string;
  surroundings?: string;
  suggestedOrientation?: string;
  observations?: string[];
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get('image');
    const location = String(form.get('location') ?? 'Telangana').slice(0, 200);
    const facing = String(form.get('facing') ?? 'East').slice(0, 30);

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Upload a plot photo (PNG, JPG, or WEBP).' }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type) || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Plot image must be PNG, JPG, or WEBP under 5 MB.' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const dataUrl = `data:${file.type};base64,${Buffer.from(bytes).toString('base64')}`;

    const ai = await callGroqJson<VisionAnalysis>({
      system:
        'You analyze residential/commercial land plot photographs for architectural pre-design. Return strict JSON with keys: terrain, roadEdge, surroundings, suggestedOrientation, observations (array of up to 3 short factual visual observations). Never claim exact parcel measurements or legal boundaries from an image.',
      user: `Analyze this uploaded plot photograph for a site near ${location} (user-indicated facing: ${facing}).`,
      imageBase64DataUrl: dataUrl,
    });

    const observations =
      ai?.observations?.length
        ? ai.observations.slice(0, 3)
        : [
            `Uploaded visual reference "${file.name}" (${Math.round(file.size / 1024)} KB) attached for preliminary context.`,
            `Site orientation set to ${facing} road frontage; verify exact boundary pegs against registered survey sketch.`,
            'Visible surface & adjacency checks should be confirmed on-site before excavation.',
          ];

    return NextResponse.json({
      source: ai ? 'ai-vision' : 'structured-checklist',
      terrain: ai?.terrain || 'Level / gently graded plot pad (visual cue — confirm on site)',
      roadEdge: ai?.roadEdge || `${facing} frontage access edge (user-entered)`,
      surroundings: ai?.surroundings || `Neighbourhood context in ${location}`,
      observations,
      confirmationRequired:
        'Please confirm your actual plot dimensions, setbacks, and boundary corners manually—exact measurements cannot be obtained from a photograph alone.',
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to analyze plot image. Please verify file format and confirm dimensions manually.' },
      { status: 400 }
    );
  }
}
