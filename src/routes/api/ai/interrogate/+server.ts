import { json } from '@sveltejs/kit';
import { askGemini, logAgent } from '$lib/server/gemini';
import type { RequestHandler } from './$types';

const FALLBACK = 'What practical problem does this item solve that your current setup cannot?';

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json().catch(() => ({}));
  const itemId = Number.isInteger(body?.itemId) ? body.itemId : null;
  const prompt = `You are a financial discipline assistant. A user has added an item to their wishlist.\n\nItem: "${String(body?.name ?? '').slice(0, 200)}"\nPrice: LKR ${Number(body?.price) || 0}\nTheir current Big-tier savings goal: "${String(body?.highTierGoal ?? 'none').slice(0, 200)}" at ${Number(body?.highTierProgress) || 0}% funded.\n\nAsk ONE sharp, non-judgmental question that makes them justify this purchase logically.\nThe question must be under 30 words. Do not lecture. Just ask the question.`;

  const text = await askGemini(prompt);
  if (!text) {
    await logAgent('interrogate', prompt, FALLBACK, false, itemId);
    return json({ result: FALLBACK, aiAvailable: false });
  }
  await logAgent('interrogate', prompt, text, true, itemId);
  return json({ result: text.trim(), aiAvailable: true });
};
