import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { env } from '$env/dynamic/private';
import * as schema from './schema';

const url = env.TURSO_DATABASE_URL || 'file:./dev.db';
const authToken = env.TURSO_AUTH_TOKEN || undefined;

const client = createClient({
  url,
  authToken,
});

export const db = drizzle(client, { schema });
