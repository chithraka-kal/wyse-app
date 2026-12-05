// One-off MongoDB -> Turso data migration. READ-ONLY on MongoDB.
// Usage: node scripts/migrate-mongo.mjs [--dry-run] [--assign-orphans-to=<username>]
// Idempotent: rows are keyed by legacy_id, so re-running skips what is already imported.
import 'dotenv/config';
import fs from 'node:fs';
import { MongoClient } from 'mongodb';
import { createClient } from '@libsql/client';

const dryRun = process.argv.includes('--dry-run');
const orphanArg = process.argv.find((a) => a.startsWith('--assign-orphans-to='));
const orphanUsername = orphanArg?.split('=')[1]?.toLowerCase();

const { MONGODB_URI, TURSO_DATABASE_URL, TURSO_AUTH_TOKEN } = process.env;
if (!MONGODB_URI || !TURSO_DATABASE_URL) throw new Error('MONGODB_URI and TURSO_DATABASE_URL are required');

const minor = (n) => Math.round((Number(n) || 0) * 100);
const iso = (d) => (d ? new Date(d).toISOString() : new Date().toISOString());
const ZONE = { incubator: 'wishlist', definite: 'saving', wishlist: 'wishlist', saving: 'saving', flash: 'flash' };
const TIER = { high: 'big', mid: 'medium', low: 'small', big: 'big', medium: 'medium', small: 'small' };
const STATUS = { active: 'active', done: 'done', removed: 'removed', dropped: 'removed' };

const mongo = new MongoClient(MONGODB_URI);
await mongo.connect();
const mdb = mongo.db();
const data = {};
for (const name of ['users', 'boards', 'items', 'funds', 'agentlogs']) {
  data[name] = await mdb.collection(name).find({}).toArray();
}
await mongo.close();

fs.mkdirSync('backups', { recursive: true });
const backup = `backups/mongo-${Date.now()}.json`;
fs.writeFileSync(backup, JSON.stringify(data, null, 2));
console.log(`Backup written: ${backup}`);
console.log(Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length])));

const turso = createClient({ url: TURSO_DATABASE_URL, authToken: TURSO_AUTH_TOKEN || undefined });
const q = async (sql, args = []) => (await turso.execute({ sql, args })).rows;
const idOf = async (table, legacy) => {
  if (!legacy) return null;
  const r = await q(`select id from ${table} where legacy_id = ?`, [String(legacy)]);
  return r[0]?.id ?? null;
};

const stats = { users: 0, boards: 0, items: 0, funds: 0, allocations: 0, skipped: 0, orphans: 0 };
let orphanUserId = null;
if (orphanUsername) {
  const r = await q('select id from users where username = ?', [orphanUsername]);
  orphanUserId = r[0]?.id ?? null;
  if (!orphanUserId) console.warn(`--assign-orphans-to user "${orphanUsername}" not found in Turso (migrated users only)`);
}

for (const u of data.users) {
  if (await idOf('users', u._id)) { stats.skipped++; continue; }
  if (dryRun) { stats.users++; continue; }
  await turso.execute({
    sql: 'insert into users (username, display_name, password_hash, password_salt, created_at, legacy_id) values (?,?,?,?,?,?)',
    args: [u.username, u.displayName, u.passwordHash, u.passwordSalt, iso(u.createdAt), String(u._id)],
  });
  stats.users++;
}
if (orphanUsername && !orphanUserId) orphanUserId = (await q('select id from users where username = ?', [orphanUsername]))[0]?.id ?? null;

for (const b of data.boards) {
  if (await idOf('boards', b._id)) { stats.skipped++; continue; }
  if (dryRun) { stats.boards++; continue; }
  await turso.execute({
    sql: 'insert into boards (user_id, name, created_at, legacy_id) values (?,?,?,?)',
    args: [await idOf('users', b.userId), b.name, iso(b.createdAt), String(b._id)],
  });
  stats.boards++;
}

for (const i of data.items) {
  if (await idOf('items', i._id)) { stats.skipped++; continue; }
  let userId = await idOf('users', i.userId);
  if (!userId) { stats.orphans++; userId = orphanUserId; }
  if (dryRun) { stats.items++; continue; }
  const zone = ZONE[i.zone] ?? 'wishlist';
  await turso.execute({
    sql: `insert into items (user_id, board_id, board_order, name, price_minor, funded_minor, zone, tier, status, priority,
          notes, url, image_url, ai_suggested, added_at, completed_at, legacy_id) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    args: [
      userId, await idOf('boards', i.boardId), i.boardOrder ?? 0, i.name, minor(i.price), minor(i.funded), zone,
      TIER[i.tier] ?? null, STATUS[i.status] ?? 'active', i.priority ?? 2, i.notes ?? '', i.url ?? '', i.imageUrl ?? '',
      i.aiSuggested ? 1 : 0, iso(i.addedAt), i.completedAt ? iso(i.completedAt) : (i.status === 'done' ? iso(i.addedAt) : null),
      String(i._id),
    ],
  });
  stats.items++;
}

for (const f of data.funds) {
  if (await idOf('funds', f._id)) { stats.skipped++; continue; }
  let userId = await idOf('users', f.userId);
  if (!userId) { stats.orphans++; userId = orphanUserId; }
  if (dryRun) { stats.funds++; continue; }
  const res = await turso.execute({
    sql: 'insert into funds (user_id, amount_minor, unallocated_minor, source, ai_assisted, received_at, legacy_id) values (?,?,?,?,?,?,?) returning id',
    args: [userId, minor(f.amount), minor(f.unallocated), f.source ?? 'manual', f.aiAssisted ? 1 : 0, iso(f.receivedAt), String(f._id)],
  });
  const fundId = res.rows[0].id;
  stats.funds++;
  for (const a of f.allocations ?? []) {
    const itemId = await idOf('items', a.itemId);
    if (!itemId) { console.warn(`allocation skipped: item ${a.itemId} not found`); continue; }
    await turso.execute({
      sql: 'insert into fund_allocations (fund_id, item_id, amount_minor) values (?,?,?)',
      args: [fundId, itemId, minor(a.amount)],
    });
    stats.allocations++;
  }
}

console.log(dryRun ? 'DRY RUN (nothing written):' : 'Imported:', stats);
if (stats.orphans && !orphanUserId) {
  console.warn(`${stats.orphans} rows have no owner (created via ADMIN_SECRET). They are imported with no user and hidden in the app. Re-run with --assign-orphans-to=<username>.`);
}
