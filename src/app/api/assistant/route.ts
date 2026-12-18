import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAiFeatureEnabled, recordAiUsageLog } from '@/lib/admin-store';
import { siteSchema, designSchema, calculate, geometry, explain, RULE_URL } from '@/lib/engine';

const input = z.object({
  question: z.string().min(1).max(1000),
  site: siteSchema,
  design: designSchema,
});

export async function POST(req: NextRequest) {
  const t0 = Date.now();
  try {
    if (!isAiFeatureEnabled('architectural_design')) {
      recordAiUsageLog({
        featureId: 'architectural_design',
        featureLabel: 'Ask Building Studio Assistant',
        provider: 'Deterministic Engine',
        model: 'go168-cited-engine',
        status: 'Blocked',
        responseTimeMs: Date.now() - t0,
        estimatedCostUsd: 0,
        errorMessage: 'Assistant paused by administrator',
      });
      return NextResponse.json(
        { error: 'Building Studio AI Assistant is temporarily paused by the administrator.' },
        { status: 503 }
      );
    }

    const { question, site, design } = input.parse(await req.json());
    const result = calculate(site, undefined, geometry(calculate(site), design).height);
    const answer = explain(result, design, question);

    recordAiUsageLog({
      featureId: 'architectural_design',
      featureLabel: 'Ask Building Studio Assistant',
      provider: 'Deterministic Engine',
      model: `go168-${result.version}`,
      status: 'Success',
      responseTimeMs: Math.max(1, Date.now() - t0),
      estimatedCostUsd: 0,
      summary: question.slice(0, 80),
    });

    return NextResponse.json({
      answer,
      citations: result.missing.length ? [] : [{ title: 'G.O.168 · Rule 5, Table III', url: RULE_URL }],
      mode: 'Deterministic cited explanation',
      version: result.version,
    });
  } catch {
    return NextResponse.json({ error: 'Check site inputs and try again.' }, { status: 400 });
  }
}
