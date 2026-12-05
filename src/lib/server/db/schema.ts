import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash').notNull(),
  passwordSalt: text('password_salt').notNull().default(''),
  createdAt: text('created_at').notNull(),
  legacyId: text('legacy_id').unique(),
});

export const boards = sqliteTable('boards', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  createdAt: text('created_at').notNull(),
  legacyId: text('legacy_id').unique(),
});

export const items = sqliteTable('items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  boardId: integer('board_id').references(() => boards.id, { onDelete: 'set null' }),
  boardOrder: integer('board_order').notNull().default(0),
  name: text('name').notNull(),
  priceMinor: integer('price_minor').notNull().default(0),
  fundedMinor: integer('funded_minor').notNull().default(0),
  zone: text('zone', { enum: ['wishlist', 'saving', 'flash'] }).notNull(),
  tier: text('tier', { enum: ['big', 'medium', 'small'] }),
  status: text('status', { enum: ['active', 'done', 'removed'] }).notNull().default('active'),
  priority: integer('priority').notNull().default(2),
  notes: text('notes').notNull().default(''),
  url: text('url').notNull().default(''),
  imageUrl: text('image_url').notNull().default(''),
  aiSuggested: integer('ai_suggested', { mode: 'boolean' }).notNull().default(false),
  addedAt: text('added_at').notNull(),
  completedAt: text('completed_at'),
  legacyId: text('legacy_id').unique(),
});

export const funds = sqliteTable('funds', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  amountMinor: integer('amount_minor').notNull(),
  unallocatedMinor: integer('unallocated_minor').notNull(),
  source: text('source').notNull().default('manual'),
  aiAssisted: integer('ai_assisted', { mode: 'boolean' }).notNull().default(false),
  receivedAt: text('received_at').notNull(),
  legacyId: text('legacy_id').unique(),
});

export const fundAllocations = sqliteTable('fund_allocations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fundId: integer('fund_id')
    .notNull()
    .references(() => funds.id, { onDelete: 'cascade' }),
  itemId: integer('item_id')
    .notNull()
    .references(() => items.id, { onDelete: 'cascade' }),
  amountMinor: integer('amount_minor').notNull(),
});

export const agentLogs = sqliteTable('agent_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  type: text('type', { enum: ['interrogate', 'allocate', 'categorise'] }).notNull(),
  itemId: integer('item_id').references(() => items.id, { onDelete: 'set null' }),
  prompt: text('prompt').notNull().default(''),
  response: text('response').notNull().default(''),
  success: integer('success', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull(),
});
