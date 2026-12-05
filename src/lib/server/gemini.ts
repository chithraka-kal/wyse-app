import { env } from '$env/dynamic/private';
import { db } from '$lib/server/db/client';
import { agentLogs } from '$lib/server/db/schema';

export async function askGemini(prompt: string, timeoutMs = 15000): Promise<string | null> {
  if (!env.GEMINI_API_KEY) return null;
  const model = env.GEMINI_MODEL || 'gemini-flash-latest';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: controller.signal,
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return typeof text === 'string' ? text : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Gemini often wraps JSON in ```json fences; strip them before parsing. */
export function parseJson<T>(text: string): T | null {
  try {
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '').trim()) as T;
  } catch {
    return null;
  }
}

export async function logAgent(
  type: 'interrogate' | 'allocate' | 'categorise',
  prompt: string,
  response: string,
  success: boolean,
  itemId: number | null = null
) {
  await db
    .insert(agentLogs)
    .values({ type, prompt, response, success, itemId, createdAt: new Date().toISOString() });
}
