// @ts-nocheck
import { fail } from '@sveltejs/kit';
import { desc, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '$lib/server/db/client';
import { items } from '$lib/server/db/schema';
import { toMinorUnits } from '$lib/utils/money';
import { tierFromPrice } from '$lib/utils/tierFromPrice';
import type { Actions, PageServerLoad } from './$types';

const createItemSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  price: z.coerce.number().min(0).default(0),
  zone: z.enum(['wishlist', 'saving', 'flash']).default('wishlist'),
  priority: z.coerce.number().int().min(1).max(3).default(2),
  notes: z.string().optional().default(''),
});

export const load = async () => {
  const allItems = await db
    .select()
    .from(items)
    .where(ne(items.status, 'removed'))
    .orderBy(desc(items.addedAt));

  return { items: allItems };
};

export const actions = {
  createItem: async ({ request }: import('./$types').RequestEvent) => {
    const formData = await request.formData();
    const parsed = createItemSchema.safeParse({
      name: formData.get('name'),
      price: formData.get('price') || 0,
      zone: formData.get('zone') || 'wishlist',
      priority: formData.get('priority') || 2,
      notes: formData.get('notes') || '',
    });

    if (!parsed.success) {
      return fail(400, { error: parsed.error.issues[0]?.message ?? 'Invalid item data' });
    }

    const { name, price, zone, priority, notes } = parsed.data;
    const priceMinor = toMinorUnits(price);
    const tier = zone === 'saving' ? tierFromPrice(price) : null;

    await db.insert(items).values({
      name,
      priceMinor,
      fundedMinor: 0,
      zone,
      tier,
      status: 'active',
      priority,
      notes,
      addedAt: new Date().toISOString(),
    });

    return { success: true };
  },

  startSaving: async ({ request }: import('./$types').RequestEvent) => {
    const formData = await request.formData();
    const id = Number(formData.get('id'));
    if (!Number.isInteger(id)) return fail(400, { error: 'Invalid item id' });

    const [item] = await db.select().from(items).where(eq(items.id, id));
    if (!item) return fail(404, { error: 'Item not found' });

    await db
      .update(items)
      .set({
        zone: 'saving',
        tier: tierFromPrice(item.priceMinor / 100),
      })
      .where(eq(items.id, id));

    return { success: true };
  },

  completeItem: async ({ request }: import('./$types').RequestEvent) => {
    const formData = await request.formData();
    const id = Number(formData.get('id'));
    const price = Number(formData.get('price'));

    if (!Number.isInteger(id)) return fail(400, { error: 'Invalid item id' });
    if (!Number.isFinite(price) || price <= 0) {
      return fail(400, { error: 'Please enter a valid price greater than 0.' });
    }

    const priceMinor = toMinorUnits(price);

    await db
      .update(items)
      .set({
        status: 'done',
        priceMinor,
        fundedMinor: priceMinor,
        tier: tierFromPrice(price),
        completedAt: new Date().toISOString(),
      })
      .where(eq(items.id, id));

    return { success: true };
  },

  addSavings: async ({ request }: import('./$types').RequestEvent) => {
    const formData = await request.formData();
    const id = Number(formData.get('id'));
    const amount = Number(formData.get('amount'));

    if (!Number.isInteger(id)) return fail(400, { error: 'Invalid item id' });
    if (!Number.isFinite(amount) || amount <= 0) {
      return fail(400, { error: 'Please enter a valid amount greater than 0.' });
    }

    const [item] = await db.select().from(items).where(eq(items.id, id));
    if (!item) return fail(404, { error: 'Item not found' });

    const nextFunded = item.fundedMinor + toMinorUnits(amount);

    await db
      .update(items)
      .set({
        fundedMinor: nextFunded,
      })
      .where(eq(items.id, id));

    return { success: true };
  },

  removeItem: async ({ request }: import('./$types').RequestEvent) => {
    const formData = await request.formData();
    const id = Number(formData.get('id'));
    if (!Number.isInteger(id)) return fail(400, { error: 'Invalid item id' });

    await db.update(items).set({ status: 'removed' }).where(eq(items.id, id));
    return { success: true };
  },
};
;null as any as PageServerLoad;;null as any as Actions;