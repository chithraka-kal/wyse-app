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
