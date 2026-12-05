import { fail } from '@sveltejs/kit';
import { and, desc, eq, ne, sum } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '$lib/server/db/client';
import { fundAllocations, funds, items } from '$lib/server/db/schema';
import { toMinorUnits } from '$lib/utils/money';
import { tierFromPrice } from '$lib/utils/tierFromPrice';
import type { Actions, PageServerLoad } from './$types';

const itemFields = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  price: z.coerce.number().min(0, 'Please enter a valid price.').default(0),
  zone: z.enum(['wishlist', 'saving', 'flash']).default('wishlist'),
  priority: z.coerce.number().int().min(1).max(3).default(2),
  notes: z.string().default(''),
  url: z.string().trim().default(''),
  aiSuggested: z.enum(['true', 'false']).default('false'),
});

const idSchema = z.coerce.number().int().positive();
const amountSchema = z.coerce.number().positive('Please enter a valid amount greater than 0.');

function tierFor(price: number) {
  return price > 0 ? tierFromPrice(price) : null;
}

async function ownedItem(userId: number, id: number) {
  const [item] = await db
    .select()
    .from(items)
    .where(and(eq(items.id, id), eq(items.userId, userId)));
  return item ?? null;
}

export const load: PageServerLoad = async ({ locals }) => {
  const userId = locals.user!.id;
  const allItems = await db
    .select()
    .from(items)
    .where(and(eq(items.userId, userId), ne(items.status, 'removed')))
    .orderBy(desc(items.addedAt));

  const [{ total }] = await db
    .select({ total: sum(funds.unallocatedMinor) })
    .from(funds)
    .where(eq(funds.userId, userId));

  return { items: allItems, availableMinor: Number(total ?? 0) };
};

export const actions: Actions = {
  createItem: async ({ request, locals }) => {
    const parsed = itemFields.safeParse(Object.fromEntries(await request.formData()));
    if (!parsed.success) return fail(400, { error: parsed.error.issues[0].message });
    const d = parsed.data;
    if (d.zone !== 'flash' && d.price <= 0) return fail(400, { error: 'Please enter a price.' });

    await db.insert(items).values({
      userId: locals.user!.id,
      name: d.name,
      priceMinor: toMinorUnits(d.price),
      zone: d.zone,
      tier: tierFor(d.price),
      priority: d.priority,
      notes: d.notes,
      url: d.url,
      aiSuggested: d.aiSuggested === 'true',
      addedAt: new Date().toISOString(),
    });
    return { success: true };
  },

  editItem: async ({ request, locals }) => {
    const form = Object.fromEntries(await request.formData());
    const id = idSchema.safeParse(form.id);
    const parsed = itemFields.safeParse(form);
    if (!id.success) return fail(400, { error: 'Invalid item id' });
    if (!parsed.success) return fail(400, { error: parsed.error.issues[0].message });
    const d = parsed.data;

    const item = await ownedItem(locals.user!.id, id.data);
    if (!item) return fail(404, { error: 'Item not found' });

    await db
      .update(items)
      .set({
        name: d.name,
        priceMinor: toMinorUnits(d.price),
        zone: d.zone,
        tier: tierFor(d.price),
        priority: d.priority,
        notes: d.notes,
        url: d.url,
      })
      .where(eq(items.id, item.id));
    return { success: true };
  },

  startSaving: async ({ request, locals }) => {
    const id = idSchema.safeParse((await request.formData()).get('id'));
    if (!id.success) return fail(400, { error: 'Invalid item id' });
    const item = await ownedItem(locals.user!.id, id.data);
    if (!item) return fail(404, { error: 'Item not found' });
    if (item.priceMinor <= 0) return fail(400, { error: 'Set a price (Edit) before saving for this item.' });

    await db
      .update(items)
      .set({ zone: 'saving', tier: tierFromPrice(item.priceMinor / 100) })
      .where(eq(items.id, item.id));
    return { success: true };
  },

  completeItem: async ({ request, locals }) => {
    const form = Object.fromEntries(await request.formData());
    const id = idSchema.safeParse(form.id);
    const price = amountSchema.safeParse(form.price);
    if (!id.success) return fail(400, { error: 'Invalid item id' });
    if (!price.success) return fail(400, { error: price.error.issues[0].message });

    const item = await ownedItem(locals.user!.id, id.data);
    if (!item) return fail(404, { error: 'Item not found' });

    const priceMinor = toMinorUnits(price.data);
    await db
      .update(items)
      .set({
        status: 'done',
        priceMinor,
        fundedMinor: priceMinor,
        tier: tierFromPrice(price.data),
        completedAt: new Date().toISOString(),
      })
      .where(eq(items.id, item.id));
    return { success: true };
  },

  removeItem: async ({ request, locals }) => {
    const id = idSchema.safeParse((await request.formData()).get('id'));
    if (!id.success) return fail(400, { error: 'Invalid item id' });
    const item = await ownedItem(locals.user!.id, id.data);
    if (!item) return fail(404, { error: 'Item not found' });

    await db.update(items).set({ status: 'removed' }).where(eq(items.id, item.id));
    return { success: true };
  },

  // Quick "Add Savings" on one item: records a fund entry fully allocated to that item.
  addSavings: async ({ request, locals }) => {
    const form = Object.fromEntries(await request.formData());
    const id = idSchema.safeParse(form.id);
    const amount = amountSchema.safeParse(form.amount);
    if (!id.success) return fail(400, { error: 'Invalid item id' });
    if (!amount.success) return fail(400, { error: amount.error.issues[0].message });

    const userId = locals.user!.id;
    const item = await ownedItem(userId, id.data);
    if (!item) return fail(404, { error: 'Item not found' });
    const amountMinor = toMinorUnits(amount.data);

    await db.transaction(async (tx) => {
      const [fund] = await tx
        .insert(funds)
        .values({
          userId,
          amountMinor,
          unallocatedMinor: 0,
          source: 'quick-add',
          receivedAt: new Date().toISOString(),
        })
        .returning({ id: funds.id });
      await tx.insert(fundAllocations).values({ fundId: fund.id, itemId: item.id, amountMinor });
      await applyFunding(tx, item, amountMinor);
    });
    return { success: true };
  },

  // Log income and (optionally) allocate it across saving items in one step.
  logFunds: async ({ request, locals }) => {
    const form = await request.formData();
    const amount = amountSchema.safeParse(form.get('amount'));
    if (!amount.success) return fail(400, { error: amount.error.issues[0].message });
    const amountMinor = toMinorUnits(amount.data);
    const userId = locals.user!.id;

    let allocations: { itemId: number; amountMinor: number }[] = [];
    try {
      const raw = JSON.parse(String(form.get('allocations') ?? '[]')) as { itemId: number; amount: number }[];
      allocations = raw
        .map((a) => ({ itemId: Number(a.itemId), amountMinor: toMinorUnits(Number(a.amount)) }))
        .filter((a) => Number.isInteger(a.itemId) && a.amountMinor > 0);
    } catch {
      return fail(400, { error: 'Invalid allocations' });
    }

    const totalAllocated = allocations.reduce((s, a) => s + a.amountMinor, 0);
    if (totalAllocated > amountMinor) return fail(400, { error: 'Allocations exceed the logged amount' });

    try {
      await db.transaction(async (tx) => {
        const [fund] = await tx
          .insert(funds)
          .values({
            userId,
            amountMinor,
            unallocatedMinor: amountMinor - totalAllocated,
            source: String(form.get('source') || 'manual'),
            aiAssisted: form.get('aiAssisted') === 'true',
            receivedAt: new Date().toISOString(),
          })
          .returning({ id: funds.id });

        for (const a of allocations) {
          const [item] = await tx
            .select()
            .from(items)
            .where(and(eq(items.id, a.itemId), eq(items.userId, userId)));
          if (!item) throw new Error(`Item not found: ${a.itemId}`);
          await tx
            .insert(fundAllocations)
            .values({ fundId: fund.id, itemId: item.id, amountMinor: a.amountMinor });
          await applyFunding(tx, item, a.amountMinor);
        }
      });
    } catch (e) {
      return fail(400, { error: e instanceof Error ? e.message : 'Failed to log funds' });
    }
    return { success: true };
  },
};

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function applyFunding(tx: Tx, item: typeof items.$inferSelect, amountMinor: number) {
  const fundedMinor = item.fundedMinor + amountMinor;
  const done = item.priceMinor > 0 && fundedMinor >= item.priceMinor && item.status !== 'done';
  await tx
    .update(items)
    .set({
      fundedMinor,
      ...(done ? { status: 'done' as const, completedAt: new Date().toISOString() } : {}),
    })
    .where(eq(items.id, item.id));
}
