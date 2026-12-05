# Wyse — Spend With Intention (SvelteKit + Turso)

> **Wyse** is a personal goal-oriented savings, wishlist, and intentional spending application migrated to **SvelteKit + TypeScript + Drizzle ORM + Turso (libSQL) + Netlify**.

---

## Stack

- **Framework**: SvelteKit (Svelte 5, TypeScript, Vite)
- **Styling**: Tailwind CSS v4
- **Database**: Turso (hosted libSQL / SQLite) via `@libsql/client`
- **ORM & Migrations**: Drizzle ORM + `drizzle-kit`
- **Validation**: Zod
- **Hosting**: Netlify (`@sveltejs/adapter-netlify`)

---

## Project Structure

```text
Wyse - App/
├── migrations/                  # Drizzle SQL migrations
├── src/
│   ├── app.html
│   ├── app.css
│   ├── lib/
│   │   ├── server/db/
│   │   │   ├── client.ts        # Server-only libSQL + Drizzle client
│   │   │   └── schema.ts        # Relational SQLite schema (integer minor units)
│   │   └── utils/
│   │       ├── money.ts         # Minor unit conversion & LKR formatting
│   │       └── tierFromPrice.ts # Auto-tier helper
│   └── routes/
│       ├── +layout.svelte
│       ├── +page.server.ts      # Server load & form actions
│       └── +page.svelte         # Dashboard UI (Flash, Wishlist, Saving For, Completed)
├── drizzle.config.ts
├── netlify.toml
├── svelte.config.js
└── vite.config.ts
```

---

## Setup & Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and set:
   ```env
   TURSO_DATABASE_URL=file:./dev.db
   TURSO_AUTH_TOKEN=
   ```
   For production, set `TURSO_DATABASE_URL` (`libsql://...`) and `TURSO_AUTH_TOKEN` in Netlify site environment variables.

3. **Generate & apply database migrations**:
   ```bash
   npm run db:generate
   npm run db:migrate
   ```

4. **Run locally**:
   ```bash
   npm run dev
   ```

5. **Type-check & build**:
   ```bash
   npm run check
   npm run build
   ```

---

## Authentication

Username/password accounts with per-user data isolation. Passwords use PBKDF2-SHA512 (same parameters as the old Next.js app, so migrated users keep their passwords). Sessions are HMAC-signed `wyse_session` cookies; `hooks.server.ts` redirects unauthenticated users to `/login`. Set `SESSION_SECRET` (falls back to `ADMIN_SECRET`).

## Features

Flash / Wishlist / Saving For (Big, Medium, Small tiers) / Completed (count, total spend, `completedAt`), Buy Next recommendation, edit / complete / remove modals, income logging with allocation, Funds history page (`/funds`), drag-and-drop Boards (`/boards`), and Gemini AI endpoints (`/api/ai/categorise`, `/interrogate`, `/allocate`) that fall back gracefully when AI is unavailable. Optional `GEMINI_MODEL` (default `gemini-flash-latest`).

## Migrating data from MongoDB

```bash
node scripts/migrate-mongo.mjs --dry-run   # preview counts, writes a JSON backup to backups/ (git-ignored)
node scripts/migrate-mongo.mjs             # import into Turso
```

Reads `MONGODB_URI` (read-only) and imports users, boards, items, funds and allocations into Turso, converting money to integer minor units and mapping old zone/tier/status names. It is idempotent (rows keyed by `legacy_id`), so re-running skips existing rows. `backups/` contains password hashes - keep it private.
