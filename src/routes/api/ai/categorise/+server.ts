import { json } from '@sveltejs/kit';
import { askGemini, logAgent, parseJson } from '$lib/server/gemini';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json().catch(() => ({}));
  const prompt = `The user pasted this text: "${String(body?.rawInput ?? '').slice(0, 500)}"\n\nExtract the product name, estimate a realistic market price in LKR, and suggest a priority (1 = urgent, 2 = normal, 3 = low).\nAlso suggest zone: "wishlist" (impulse/new desire) or "saving" (actively saving for it).\n\nReturn ONLY valid JSON - no explanation, no markdown:\n{ "name": "...", "price": number, "priority": 1|2|3, "zone": "wishlist"|"saving" }`;

  const text = await askGemini(prompt);
  if (!text) {
    await logAgent('categorise', prompt, 'Gemini unavailable', false);
    return json({ result: null, aiAvailable: false, message: 'AI unavailable' });
  }
  const parsed = parseJson<{ name: string; price: number; priority: 1 | 2 | 3; zone: string }>(text);
  await logAgent('categorise', prompt, text, !!parsed);
  if (!parsed) return json({ result: null, aiAvailable: false, message: 'AI returned invalid JSON' });
  return json({ result: parsed, aiAvailable: true });
};
