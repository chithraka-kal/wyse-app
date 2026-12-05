import { desc, eq, inArray } from 'drizzle-orm';
import { db } from '$lib/server/db/client';
import { fundAllocations, funds, items } from '$lib/server/db/schema';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const rows = await db
    .select()
    .from(funds)
    .where(eq(funds.userId, locals.user!.id))
    .orderBy(desc(funds.receivedAt));

  const allocs = rows.length
    ? await db
        .select({
          fundId: fundAllocations.fundId,
          amountMinor: fundAllocations.amountMinor,
          itemName: items.name,
        })
        .from(fundAllocations)
        .innerJoin(items, eq(items.id, fundAllocations.itemId))
        .where(
          inArray(
            fundAllocations.fundId,
            rows.map((r) => r.id)
          )
        )
    : [];

  return {
    funds: rows.map((f) => ({ ...f, allocations: allocs.filter((a) => a.fundId === f.id) })),
  };
};
