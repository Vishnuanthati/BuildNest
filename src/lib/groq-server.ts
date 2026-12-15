export async function callGroqJson<T>(options: {
  system: string;
  user: string;
  imageBase64DataUrl?: string;
}): Promise<T | null> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) return null;

  const model = options.imageBase64DataUrl
    ? process.env.GROQ_VISION_MODEL?.trim() || 'meta-llama/llama-4-scout-17b-16e-instruct'
    : process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile';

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
      signal: AbortSignal.timeout(15000),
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

    if (!res.ok) return null;
    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = payload.choices?.[0]?.message?.content;
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
