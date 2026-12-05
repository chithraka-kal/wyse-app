import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '$lib/server/db/client';
import { users } from '$lib/server/db/schema';
import { hashPassword, setSession, verifyPassword } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (locals.user) throw redirect(303, '/');
};

const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, 'Username and password are required'),
  password: z.string().min(1, 'Username and password are required'),
});

const registerSchema = loginSchema.extend({
  displayName: z.string().trim().min(1, 'Display name, username, and password are required'),
});

export const actions: Actions = {
  login: async ({ request, cookies }) => {
    const form = Object.fromEntries(await request.formData());
    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) return fail(400, { mode: 'login', error: parsed.error.issues[0].message });

    const [user] = await db.select().from(users).where(eq(users.username, parsed.data.username));
    const valid = user && (await verifyPassword(parsed.data.password, user.passwordSalt, user.passwordHash));
    if (!user || !valid) return fail(401, { mode: 'login', error: 'Invalid username or password' });

    setSession(cookies, user.id);
    throw redirect(303, '/');
  },

  register: async ({ request, cookies }) => {
    const form = Object.fromEntries(await request.formData());
    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) return fail(400, { mode: 'register', error: parsed.error.issues[0].message });

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.username, parsed.data.username));
    if (existing) return fail(409, { mode: 'register', error: 'Username is already taken' });

    const { salt, hash } = await hashPassword(parsed.data.password);
    const [created] = await db
      .insert(users)
      .values({
        username: parsed.data.username,
        displayName: parsed.data.displayName,
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: new Date().toISOString(),
      })
      .returning({ id: users.id });

    setSession(cookies, created.id);
    throw redirect(303, '/');
  },
};
