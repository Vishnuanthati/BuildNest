import { isAiFeatureEnabled, recordAiUsageLog } from './admin-store';
import type { AiFeatureId } from './admin-types';

export async function callGroqJson<T>(options: {
  system: string;
  user: string;
  imageBase64DataUrl?: string;
  featureId?: AiFeatureId;
  featureLabel?: string;
}): Promise<T | null> {
  const featureId = options.featureId || 'architectural_design';
  const featureLabel = options.featureLabel || 'AI Architectural Design Generation';
  const t0 = Date.now();

  if (!isAiFeatureEnabled(featureId)) {
    recordAiUsageLog({
      featureId,
      featureLabel,
      provider: 'Deterministic Engine',
      model: 'deterministic-rules-v1',
      status: 'Blocked',
      responseTimeMs: Date.now() - t0,
      estimatedCostUsd: 0,
      summary: 'AI feature disabled in Admin Settings; deterministic fallback used',
    });
    return null;
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  const model = options.imageBase64DataUrl
    ? process.env.GROQ_VISION_MODEL?.trim() || 'meta-llama/llama-4-scout-17b-16e-instruct'
    : process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile';

  if (!apiKey) {
    recordAiUsageLog({
      featureId,
      featureLabel,
      provider: 'Deterministic Engine',
      model: 'deterministic-rules-v1',
      status: 'Fallback',
      responseTimeMs: Math.max(2, Date.now() - t0),
      estimatedCostUsd: 0,
      summary: 'GROQ_API_KEY unconfigured; deterministic engine responded',
    });
    return null;
  }

  const userContent = options.imageBase64DataUrl
    ? [
        { type: 'text', text: options.user },
        { type: 'image_url', image_url: { url: options.imageBase64DataUrl } },
      ]
    : options.user;

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(4200),
      body: JSON.stringify({
        model,
        temperature: 0.25,
        max_tokens: 700,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: options.system },
          { role: 'user', content: userContent },
        ],
      }),
    });

    const elapsed = Date.now() - t0;
    if (!res.ok) {
      recordAiUsageLog({
        featureId,
        featureLabel,
        provider: 'Groq Cloud',
        model,
        status: 'Failed',
        responseTimeMs: elapsed,
        estimatedCostUsd: 0,
        errorMessage: `Groq HTTP ${res.status}`,
      });
      return null;
    }
    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = payload.choices?.[0]?.message?.content;
    if (!raw) {
      recordAiUsageLog({
        featureId,
        featureLabel,
        provider: 'Groq Cloud',
        model,
        status: 'Failed',
        responseTimeMs: elapsed,
        estimatedCostUsd: 0,
        errorMessage: 'Empty model response',
      });
      return null;
    }

    recordAiUsageLog({
      featureId,
      featureLabel,
      provider: 'Groq Cloud',
      model,
      status: 'Success',
      responseTimeMs: elapsed,
      estimatedCostUsd: 0.00042,
    });
    return JSON.parse(raw) as T;
  } catch (err) {
    recordAiUsageLog({
      featureId,
      featureLabel,
      provider: 'Groq Cloud',
      model,
      status: 'Failed',
      responseTimeMs: Date.now() - t0,
      estimatedCostUsd: 0,
      errorMessage: err instanceof Error ? err.message : 'Groq request error',
    });
    return null;
  }
}
