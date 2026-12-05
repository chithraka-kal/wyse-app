import { fail } from '@sveltejs/kit';
import { and, asc, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '$lib/server/db/client';
import { boards, items } from '$lib/server/db/schema';
import type { Actions, PageServerLoad } from './$types';

const idSchema = z.coerce.number().int().positive();
const nameSchema = z.string().trim().min(1, 'Board name is required').max(80);

export const load: PageServerLoad = async ({ locals }) => {
  const userId = locals.user!.id;
  const [userBoards, userItems] = await Promise.all([
    db.select().from(boards).where(eq(boards.userId, userId)).orderBy(asc(boards.createdAt)),
    db
      .select()
      .from(items)
      .where(and(eq(items.userId, userId), ne(items.status, 'removed'), ne(items.status, 'done')))
      .orderBy(asc(items.boardOrder)),
  ]);
  return { boards: userBoards, items: userItems };
};

async function ownedBoard(userId: number, id: number) {
  const [b] = await db.select().from(boards).where(and(eq(boards.id, id), eq(boards.userId, userId)));
  return b ?? null;
}

export const actions: Actions = {
  createBoard: async ({ request, locals }) => {
    const name = nameSchema.safeParse((await request.formData()).get('name'));
    if (!name.success) return fail(400, { error: name.error.issues[0].message });
    await db
      .insert(boards)
      .values({ userId: locals.user!.id, name: name.data, createdAt: new Date().toISOString() });
    return { success: true };
  },

  renameBoard: async ({ request, locals }) => {
    const form = await request.formData();
    const id = idSchema.safeParse(form.get('id'));
    const name = nameSchema.safeParse(form.get('name'));
    if (!id.success || !name.success) return fail(400, { error: 'Invalid board' });
    if (!(await ownedBoard(locals.user!.id, id.data))) return fail(404, { error: 'Board not found' });
    await db.update(boards).set({ name: name.data }).where(eq(boards.id, id.data));
    return { success: true };
  },

  deleteBoard: async ({ request, locals }) => {
    const id = idSchema.safeParse((await request.formData()).get('id'));
    if (!id.success) return fail(400, { error: 'Invalid board' });
    const userId = locals.user!.id;
    if (!(await ownedBoard(userId, id.data))) return fail(404, { error: 'Board not found' });
    await db.update(items).set({ boardId: null, boardOrder: 0 }).where(and(eq(items.boardId, id.data), eq(items.userId, userId)));
    await db.delete(boards).where(eq(boards.id, id.data));
    return { success: true };
  },

  // boardId empty/0 => unassigned
  moveItem: async ({ request, locals }) => {
    const form = await request.formData();
    const itemId = idSchema.safeParse(form.get('itemId'));
    if (!itemId.success) return fail(400, { error: 'Invalid item' });
    const userId = locals.user!.id;

    const rawBoard = String(form.get('boardId') ?? '');
    let boardId: number | null = null;
    if (rawBoard) {
      const b = idSchema.safeParse(rawBoard);
      if (!b.success || !(await ownedBoard(userId, b.data))) return fail(404, { error: 'Board not found' });
      boardId = b.data;
    }
    await db
      .update(items)
      .set({ boardId })
      .where(and(eq(items.id, itemId.data), eq(items.userId, userId)));
    return { success: true };
  },
};
