import { json } from '@sveltejs/kit';
import { askGemini, logAgent, parseJson } from '$lib/server/gemini';
import type { RequestHandler } from './$types';

type Target = { itemId: number; name: string; price: number; funded: number; priority: number };

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json().catch(() => ({}));
  const amount = Number(body?.amount) || 0;
  const targets: Target[] = Array.isArray(body?.items) ? body.items.slice(0, 50) : [];
  const prompt = `The user received LKR ${amount} and is saving for these items (JSON): ${JSON.stringify(targets)}.\nDistribute the money across the items, favouring urgent (priority 1) and nearly funded items. Never allocate more than an item's remaining need (price - funded) and never more than LKR ${amount} in total.\n\nReturn ONLY valid JSON array - no explanation, no markdown:\n[{ "itemId": number, "amount": number }]`;

  const text = await askGemini(prompt);
  if (!text) {
    await logAgent('allocate', prompt, 'Gemini unavailable', false);
    return json({ result: [], aiAvailable: false, message: 'AI unavailable. Fill manually.' });
  }
  const parsed = parseJson<{ itemId: number; amount: number }[]>(text);
  if (!Array.isArray(parsed)) {
    await logAgent('allocate', prompt, text, false);
    return json({ result: [], aiAvailable: false, message: 'AI unavailable. Fill manually.' });
  }

  // Never trust model output: clamp to known items, remaining need, and the total.
  let left = amount;
  const clean: { itemId: number; amount: number }[] = [];
  for (const entry of parsed) {
    const t = targets.find((x) => x.itemId === entry.itemId);
    const give = Math.min(Number(entry.amount) || 0, t ? Math.max(t.price - t.funded, 0) : 0, left);
    if (t && give > 0) {
      clean.push({ itemId: t.itemId, amount: Math.round(give * 100) / 100 });
      left -= give;
    }
  }
  await logAgent('allocate', prompt, text, true);
  return json({ result: clean, aiAvailable: true });
};
