# Migration Guide: Next.js + MongoDB → SvelteKit + TypeScript + Turso (SQLite/libSQL) + Drizzle + Netlify

**Document type:** Agent-executable migration and architecture
specification\
**Project:** Personal expense tracker\
**Target architecture:** SvelteKit + TypeScript + Drizzle ORM + Turso +
Netlify\
**Migration principle:** Preserve existing behaviour and data; do not
redesign the product unless required for compatibility.\
**Status:** Implementation guide --- the coding agent must inspect the
existing repository before making changes.

------------------------------------------------------------------------

## 0. Mission and non-negotiable rules

Migrate the existing personal expense tracker from its current Next.js /
MongoDB / Netlify setup to:

-   **UI and application framework:** SvelteKit
-   **Language:** TypeScript
-   **Build tool:** Vite (managed by SvelteKit; do not create a separate
    Vite app)
-   **Server/API:** SvelteKit server routes and form actions where
    appropriate
-   **Database:** Turso hosted SQLite-compatible database (libSQL)
-   **Database access:** Drizzle ORM with the `@libsql/client` driver
-   **Hosting:** Netlify using the official SvelteKit adapter
-   **Source control:** Keep the existing Git repository unless there is
    a compelling reason not to

### Critical rules

1.  **Inspect before changing.** Read the entire existing project
    structure, package manifest, routes, components, database models,
    API handlers, authentication, environment variables, tests, and
    deployment configuration.
2.  **Do not invent existing features.** Build a feature inventory from
    the actual source. Preserve all existing functionality, labels,
    calculations, validations, filters, charts, responsive behaviour,
    and user workflows.
3.  **Do not silently discard data.** Back up and export MongoDB data
    before any destructive operation. Never drop or modify the
    production MongoDB database during migration.
4.  **Do not put secrets in browser code.** Turso credentials and all
    privileged database access must remain server-side.
5.  **Do not use a local SQLite file as Netlify Function persistent
    storage.** Netlify function filesystems are not a reliable
    persistent database. Use Turso as the remote database.
6.  **Do not expose database credentials or privileged operations
    through public endpoints.**
7.  **Keep the app private if it is currently private.** Do not
    introduce public sign-up, public data access, or multi-user features
    unless the existing application already has them or the owner
    explicitly requests them.
8.  **Do not change the visual design unnecessarily.** Migration is not
    a redesign.
9.  **Use migrations, not schema auto-sync in production.** Commit
    generated SQL migrations and apply them deliberately.
10. **Do not claim the app is faster without measuring it.** Capture
    baseline and post-migration performance.
11. **No unrequested paid services.** Check free-tier limits and current
    provider terms before depending on a feature. Free-tier limits can
    change.
12. **No destructive cutover until acceptance tests pass and a verified
    backup exists.**

------------------------------------------------------------------------

## 1. Target architecture

### 1.1 High-level architecture

``` text
                         ┌──────────────────────────┐
                         │       User Browser       │
                         │                          │
                         │  Svelte components       │
                         │  Client-side interactions│
                         │  Charts / UI state       │
                         └────────────┬─────────────┘
                                      │ HTTPS
                                      ▼
                         ┌──────────────────────────┐
                         │       Netlify CDN        │
                         │ Static assets / routing  │
                         └────────────┬─────────────┘
                                      │
                         SSR / server requests
                                      │
                                      ▼
                         ┌──────────────────────────┐
                         │  SvelteKit on Netlify    │
                         │                          │
                         │ +page.server.ts          │
                         │ +server.ts               │
                         │ server-only services    │
                         │ validation / auth        │
                         └────────────┬─────────────┘
                                      │ TLS
                                      ▼
                         ┌──────────────────────────┐
                         │     Turso / libSQL       │
                         │                          │
                         │ users (if applicable)   │
                         │ accounts (if applicable)│
                         │ categories              │
                         │ transactions            │
                         │ budgets                 │
                         │ settings                │
                         └──────────────────────────┘
```

### 1.2 Responsibility boundaries

**Browser** - Renders pages and interactive components. - Holds
temporary UI state only. - Sends requests to SvelteKit
endpoints/actions. - Never connects directly to Turso. - Never receives
`TURSO_AUTH_TOKEN`. - May perform harmless display calculations, but the
server remains authoritative for persisted data and financial
calculations.

**SvelteKit server** - Validates every input. - Enforces
authentication/authorization where applicable. - Performs database
reads/writes. - Applies business rules. - Returns only the fields
required by the UI. - Handles errors without exposing secrets or stack
traces. - Is the only application layer allowed to use the Turso client.

**Turso** - Persistent remote SQLite-compatible data store. - Stores the
migrated application data. - Is accessed over the network from
server-side code.

**Netlify** - Hosts static assets through its CDN. - Runs SvelteKit
server-rendering and server endpoints through its supported
adapter/runtime. - Stores environment variables in the Netlify site
configuration. - Is not the database and must not be treated as
persistent disk storage.

### 1.3 Request lifecycle

Example: adding an expense.

1.  User opens the add-expense UI.
2.  User enters amount, date, category, description, and any other
    fields supported by the current app.
3.  Browser performs basic usability validation.
4.  Browser submits to a SvelteKit form action or API endpoint.
5.  Server validates the payload again using a shared schema.
6.  Server checks authentication/ownership if applicable.
7.  Server validates category and business constraints.
8.  Server writes the transaction using a parameterized Drizzle query.
9.  Server returns success and the created record or
    redirects/revalidates the relevant page.
10. UI updates from the server result.
11. Errors are displayed safely and do not leak SQL, credentials, or
    stack traces.

------------------------------------------------------------------------

## 2. Phase 0 --- Repository discovery and baseline

The agent must complete this phase before implementing the migration.

### 2.1 Inspect the repository

Record:

-   Current framework and exact version.
-   Node.js version and package manager.
-   Existing scripts and dependencies.
-   App routes and layouts.
-   Components and shared UI.
-   API routes/server actions.
-   MongoDB connection implementation.
-   MongoDB collections and document shapes.
-   Authentication and authorization, if present.
-   Environment variable names (never print secret values).
-   Image/file upload services, if any.
-   Charts, date libraries, icons, UI libraries, and CSS framework.
-   Tests, linting, formatting, and type-checking setup.
-   Netlify configuration, redirects, headers, build command, and
    publish directory.
-   Any scheduled tasks, webhooks, external integrations, or background
    jobs.

Do not assume that the application contains only expense CRUD. Verify
all features from the code.

### 2.2 Create a feature inventory

Create `MIGRATION_INVENTORY.md` with a table:

  ---------------------------------------------------------------------------------------
  Feature          Existing         Routes/components/API   Data required  Migration
                   implementation                                          status
  ---------------- ---------------- ----------------------- -------------- --------------
  Dashboard        Inspect          Inspect                 Inspect        Not started

  Add transaction  Inspect          Inspect                 Inspect        Not started

  Edit transaction Inspect          Inspect                 Inspect        Not started

  Delete           Inspect          Inspect                 Inspect        Not started
  transaction                                                              

  Categories       Inspect          Inspect                 Inspect        Not started

  Monthly reports  Inspect          Inspect                 Inspect        Not started

  Budgets          Inspect          Inspect                 Inspect        Not started

  Search/filter    Inspect          Inspect                 Inspect        Not started

  Export/import    Inspect          Inspect                 Inspect        Not started

  Authentication   Inspect          Inspect                 Inspect        Not started
  ---------------------------------------------------------------------------------------

Add every additional feature actually found in the repository. Do not
mark a feature complete until it passes a test.

### 2.3 Capture baseline

Before migration, record:

-   Production URL and current deployment commit.
-   A screenshot of each major screen at desktop and mobile widths.
-   Current bundle/build output if available.
-   Initial page-load measurements using Lighthouse or browser
    performance tools.
-   Main interaction timings: dashboard load, transaction list load,
    create transaction, report generation.
-   Existing database record counts by collection.
-   A sanitized MongoDB export or backup location.
-   Existing known bugs. Do not accidentally treat pre-existing bugs as
    migration regressions.

### 2.4 Baseline acceptance

The existing app must remain operational while the replacement is built.
Work on a migration branch or separate deployment preview.

------------------------------------------------------------------------

## 3. Phase 1 --- Data model design

The agent must inspect real MongoDB documents before finalizing the
schema. The following is a proposed relational starting point, not
permission to discard fields.

### 3.1 Relational modelling principles

-   Use SQLite `INTEGER` primary keys for simple local identifiers, or
    text UUIDs if existing identifiers must remain stable.
-   Use foreign keys for relationships.
-   Store timestamps in UTC in a consistent ISO-8601 representation or
    integer Unix time. Pick one convention and use it consistently.
-   Store calendar-only transaction dates as `YYYY-MM-DD` text if they
    represent a date rather than an instant.
-   Store money as **integer minor units** (for example, cents) wherever
    possible. Never use floating-point values for financial arithmetic.
-   Preserve the original currency and precision rules. Do not assume
    every amount is LKR or that all currencies have two decimal places.
-   Store a currency code such as `LKR` with each transaction if
    multiple currencies are possible; otherwise preserve the current
    app's currency model.
-   Keep descriptions and notes as text, not JSON, unless the current
    data genuinely requires structured JSON.
-   Add indexes based on actual query patterns.
-   Add `created_at` and `updated_at` where useful and preserve original
    timestamps during import.
-   Use explicit deletion semantics. If the existing app uses soft
    deletion, preserve it.

### 3.2 Proposed tables

Only create tables that correspond to existing features.

#### `transactions`

Suggested columns:

  -----------------------------------------------------------------------
  Column                  Suggested type          Notes
  ----------------------- ----------------------- -----------------------
  `id`                    INTEGER PRIMARY KEY or  Preserve legacy IDs in
                          TEXT                    a separate column if
                                                  necessary

  `amount_minor`          INTEGER NOT NULL        Amount in minor
                                                  currency units

  `currency`              TEXT NOT NULL           ISO currency code if
                                                  applicable

  `type`                  TEXT NOT NULL           e.g. `expense`,
                                                  `income`; use existing
                                                  domain values

  `category_id`           INTEGER/TEXT            Foreign key if
                                                  categories exist

  `description`           TEXT                    Nullable if currently
                                                  optional

  `transaction_date`      TEXT NOT NULL           `YYYY-MM-DD` for
                                                  date-only semantics

  `created_at`            TEXT/INTEGER            Preserve source
                                                  timestamp

  `updated_at`            TEXT/INTEGER            Preserve source
                                                  timestamp

  `deleted_at`            TEXT/INTEGER            Only if soft delete is
                                                  required

  `legacy_id`             TEXT UNIQUE             Optional mapping to
                                                  MongoDB `_id`
  -----------------------------------------------------------------------

Additional fields found in the MongoDB model must be migrated.

#### `categories`

Suggested columns:

-   `id`
-   `name`
-   `type` or category scope if the current app distinguishes income and
    expense
-   `icon` / `color` if used by the UI
-   `sort_order` if used
-   `created_at`
-   `updated_at`
-   `legacy_id` if required

Do not impose global unique category names if the existing app allows
duplicate names in different scopes.

#### `budgets`

Create only if the app currently supports budgets.

Possible columns:

-   `id`
-   `category_id` (nullable if an overall budget is supported)
-   `amount_minor`
-   `currency`
-   `period` / `month`
-   `created_at`
-   `updated_at`

Define uniqueness and period rules from existing behaviour.

#### `settings`

Use only for actual persistent settings. Prefer typed columns for
important settings. JSON can be used for flexible, non-critical settings
if the existing design needs it.

#### `users` / ownership

If the current application has authentication or multiple users, create
a users/ownership model and scope all user-owned records by `user_id`.
If the app is a single-user private app with no user system, do not
introduce a complex user table just for appearance.

### 3.3 Financial precision

Never do this:

``` ts
const total = 0.1 + 0.2;
```

for authoritative financial calculations.

Use integer minor units:

``` ts
const amountMinor = 125050; // e.g. 1,250.50 for a 2-decimal currency
const totalMinor = transactions.reduce(
  (sum, transaction) => sum + transaction.amountMinor,
  0
);
```

Important: - Confirm the currency's minor-unit precision. - Validate
amounts are finite, positive where required, and within safe integer
bounds. - Do not silently round imported data. - Preserve original
amount and currency values in an audit/export mapping if conversion is
necessary. - Format amounts only at the presentation layer using
`Intl.NumberFormat`.

### 3.4 SQLite constraints and indexes

-   Enable and verify foreign-key enforcement for the chosen
    Turso/libSQL connection and migration environment.
-   Add `NOT NULL`, `CHECK`, `UNIQUE`, and foreign-key constraints where
    compatible with existing rules.
-   Add indexes for common filters, such as transaction date, category,
    type, and user ownership.
-   Avoid adding indexes speculatively; inspect actual query patterns.
-   Use parameterized statements through Drizzle. Never concatenate user
    input into SQL.
-   Define delete behaviour (`RESTRICT`, `CASCADE`, or `SET NULL`)
    deliberately.

------------------------------------------------------------------------

## 4. Phase 2 --- Create the SvelteKit application

### 4.1 Tooling

Use the current stable SvelteKit project setup and official Netlify
adapter. Confirm current compatibility before pinning versions.

Recommended dependencies (verify current package names/compatibility at
implementation time):

**Runtime** - `@sveltejs/kit` - `svelte` - `vite` - `typescript` -
`@sveltejs/adapter-netlify` - `@libsql/client` - `drizzle-orm` - `zod`
(or another single validation library)

**Development** - `drizzle-kit` - `svelte-check` - `@types/node` if
needed - ESLint/Prettier tooling compatible with the selected Svelte
version - Test tooling appropriate to the project

Do not install duplicate libraries for the same job. Keep dependencies
minimal.

### 4.2 Suggested project structure

Adapt this to the existing app's complexity. Do not create empty
abstraction layers.

``` text
expense-tracker/
├── migrations/
│   ├── 0000_initial_schema.sql
│   └── ...
├── scripts/
│   ├── export-mongodb.ts
│   ├── import-turso.ts
│   └── verify-migration.ts
├── src/
│   ├── app.html
│   ├── app.css
│   ├── hooks.server.ts
│   ├── lib/
│   │   ├── components/
│   │   ├── schemas/
│   │   │   └── transaction.ts
│   │   ├── types/
│   │   ├── utils/
│   │   │   ├── money.ts
│   │   │   └── dates.ts
│   │   └── server/
│   │       ├── db/
│   │       │   ├── client.ts
│   │       │   ├── schema.ts
│   │       │   └── queries/
│   │       ├── services/
│   │       └── auth/
│   └── routes/
│       ├── +layout.svelte
│       ├── +layout.server.ts
│       ├── +page.svelte
│       ├── +page.server.ts
│       ├── transactions/
│       │   ├── +page.svelte
│       │   ├── +page.server.ts
│       │   └── [id]/
│       └── api/
│           └── .../
├── drizzle.config.ts
├── netlify.toml
├── svelte.config.js
├── vite.config.ts
├── tsconfig.json
├── package.json
├── .env.example
└── README.md
```

Use SvelteKit's `$lib/server` convention for server-only modules where
possible. Do not import server-only modules from `.svelte` client
components or universal modules.

### 4.3 SvelteKit conventions

-   Use `+page.server.ts` for server-side page data and form actions.
-   Use `+server.ts` for HTTP API endpoints required by external clients
    or client-side API calls.
-   Prefer SvelteKit form actions for ordinary first-party forms when
    they simplify the implementation.
-   Use `load` functions to fetch the minimum data needed by each page.
-   Keep database calls out of `.svelte` components.
-   Use `redirect`, `fail`, and error handling according to SvelteKit
    conventions.
-   Avoid putting secrets or privileged data in universal `load`
    functions.
-   Do not disable SSR globally just to make migration easier.
-   Use Svelte's current syntax for the installed version; do not mix
    legacy and runes syntax indiscriminately.
-   Keep route files thin; put reusable business logic in server-side
    services.

------------------------------------------------------------------------

## 5. Phase 3 --- Turso and Drizzle configuration

### 5.1 Create the database

1.  Create a Turso account.
2.  Create a database in an appropriate region close to the expected
    user base, after checking current region availability.
3.  Generate a database authentication token with only the privileges
    required by the application.
4.  Record the database URL and token in a secure password manager or
    deployment secret store.
5.  Do not commit credentials.
6.  Do not paste credentials into source files, issue descriptions,
    logs, or AI prompts.

The application must work with separate local/development and production
databases. Never run development migrations against production
accidentally.

### 5.2 Environment variables

Create `.env.example` with names only:

``` dotenv
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=
```

Add other variables only if the inspected app requires them, such as
session secrets or OAuth credentials.

Rules: - Do not prefix secrets with `PUBLIC_` or `VITE_`. - Do not
access secrets in browser code. - Configure the same variable names in
Netlify site environment settings. - Use separate credentials/databases
for preview and production where feasible. - Never log the token.

### 5.3 Database client

Create one server-only database client module, for example:

`src/lib/server/db/client.ts`

Responsibilities: - Read `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`
from private environment variables. - Fail fast with a clear
configuration error if required variables are missing. - Create the
libSQL client. - Create the Drizzle instance using the schema. - Export
only server-side database access. - Avoid creating a new client for
every query. - Do not create a module-level connection during browser
imports.

Use the current recommended SvelteKit private environment API for the
installed version. Keep the database module under `$lib/server`.

### 5.4 Drizzle schema and migrations

-   Define the schema in `src/lib/server/db/schema.ts`.
-   Configure `drizzle.config.ts` using the current
    Turso/libSQL-compatible Drizzle configuration.
-   Generate SQL migrations.
-   Review every generated migration manually.
-   Commit migration SQL.
-   Apply migrations to a development database first.
-   Verify schema and constraints after migration.
-   Apply production migrations as a deliberate deployment step, not
    automatically on every function invocation.

Do not use `drizzle-kit push` as an unreviewed production deployment
strategy.

### 5.5 Connection and query considerations

-   Turso is remote: each query may involve network latency.
-   Avoid N+1 queries.
-   Fetch related data in a small number of queries or joins.
-   Use transactions for multi-step writes that must be atomic.
-   Paginate transaction lists if they can grow significantly.
-   Use indexes matching real query predicates and sort orders.
-   Avoid loading the entire transaction history for every page.
-   Cache only data that is safe to cache and can be invalidated
    correctly.
-   Do not assume SQLite-specific behaviour is identical across local
    SQLite and the hosted libSQL service; test against the actual Turso
    database.

------------------------------------------------------------------------

## 6. Phase 4 --- Migration of MongoDB data

This is a critical phase. Keep the old database intact.

### 6.1 Data migration plan

1.  Identify every MongoDB collection used by the app.
2.  Inspect representative documents and edge cases.
3.  Create a verified MongoDB backup/export.
4.  Create a deterministic mapping from each MongoDB collection/document
    to its relational table/row.
5.  Preserve original MongoDB `_id` values in `legacy_id` or a mapping
    table.
6.  Convert BSON types deliberately:
    -   `ObjectId` → stable text representation.
    -   `Date` → agreed UTC timestamp or date-only representation.
    -   `Decimal128` → exact decimal parsing, then integer minor units
        if appropriate.
    -   Missing fields → nullable/default only if consistent with
        existing semantics.
    -   Arrays/objects → normalized related tables or JSON text only
        when justified.
7.  Import into a development Turso database.
8.  Compare counts, sums, date ranges, category references, and sample
    records.
9.  Test app behaviour against imported data.
10. Repeat import into production only after acceptance and with a
    verified backup.

### 6.2 Idempotency

The import script must be safe to rerun without creating duplicate rows.

Use a stable unique legacy identifier and upsert or explicit skip/update
rules. Document the rule. Do not rely on row order or generated IDs.

### 6.3 Financial reconciliation

The verification script must compare, at minimum:

-   Total document count per collection/table.
-   Count of expenses and income separately if applicable.
-   Total amount by currency.
-   Totals by month.
-   Totals by category.
-   Minimum and maximum transaction dates.
-   Null/missing field counts.
-   Duplicate legacy IDs.
-   Orphaned category references.
-   Sample records, including edge cases.

Compare amounts exactly in the chosen integer minor-unit representation.
Any mismatch must be explained and resolved before cutover.

### 6.4 Rollback

Until cutover is accepted: - Keep the MongoDB source unchanged. - Keep
the old application deployable. - Keep a dated backup/export. - Record
the production database migration version. - Document how to restore the
previous Netlify deployment and continue using the old MongoDB backend.

Do not dual-write to MongoDB and Turso unless a separately designed,
tested consistency strategy is explicitly approved. Prefer a controlled
maintenance/cutover window for a small personal app.

------------------------------------------------------------------------

## 7. Phase 5 --- Rebuild application features

The agent must use `MIGRATION_INVENTORY.md` as the source of truth.

For every feature:

1.  Map the existing route/component/API.
2.  Map the required database queries.
3.  Rebuild the UI in Svelte while preserving visible behaviour.
4.  Rebuild server-side logic.
5.  Add server-side validation.
6.  Add tests.
7.  Compare the result with the original app.
8.  Mark the inventory item complete only after verification.

### 7.1 Validation

Use one shared schema per domain operation where practical. Validate on
the server even if the browser validates too.

For transaction creation/update, validate: - Required fields. - Amount
is valid and within safe limits. - Currency is supported. - Type is an
allowed existing value. - Date is valid. - Category exists and is valid
for the transaction type. - Text length limits. - Ownership/access
rights where applicable.

Never trust IDs, totals, user IDs, or permissions submitted by the
browser.

### 7.2 Financial calculations

Create shared, tested helpers for: - Monthly totals. - Income/expense
totals. - Category totals. - Budget remaining. - Date-range
calculations. - Currency formatting.

Use integer minor units for arithmetic. Keep date handling explicit: -
Decide the user's reporting timezone. - Distinguish a date-only
transaction date from an absolute timestamp. - Avoid converting
`YYYY-MM-DD` to local time in ways that shift the displayed day. - Test
month boundaries, leap years, and timezone offsets.

### 7.3 Reports and charts

-   Preserve existing report definitions and filters.
-   Query only the required period/data.
-   Prefer server-side aggregation for large histories.
-   Keep chart rendering in the browser if the current app does so.
-   Ensure chart totals match the transaction list and database
    aggregates.
-   Handle empty states and missing categories.

### 7.4 Error handling

-   Show friendly errors for validation and expected failures.
-   Log useful server-side context without secrets or personal financial
    details.
-   Do not expose stack traces, SQL text, tokens, or database URLs to
    users.
-   Handle network/database failures with a retry-safe message.
-   Prevent duplicate form submissions where practical.
-   Ensure failed writes do not display as successful.

------------------------------------------------------------------------

## 8. Phase 6 --- Security and privacy

Even a personal finance app contains sensitive information.

### 8.1 Access control

First determine the current security model.

-   If there is existing authentication, preserve it and migrate it
    securely.
-   If access is restricted through an existing private mechanism,
    preserve that mechanism.
-   Do not accidentally turn a private app into a public app.
-   If there is no authentication, document the current exposure and
    obtain explicit approval before introducing or changing access
    controls.
-   Never rely on hiding UI elements as authorization.

### 8.2 Secrets

-   Turso token must remain server-only.
-   Session secrets and OAuth secrets must remain server-only.
-   Never commit `.env`, `.env.local`, production exports, or database
    files.
-   Ensure `.gitignore` covers local environment files and migration
    exports.
-   Rotate any credential accidentally committed or exposed.

### 8.3 Input and query security

-   Use parameterized Drizzle queries.
-   Validate all input server-side.
-   Validate route parameters before database access.
-   Avoid unsafe dynamic SQL identifiers.
-   Apply ownership checks to every read/update/delete if multiple users
    exist.
-   Prevent mass assignment: explicitly choose writable fields.
-   Add CSRF protections appropriate to the SvelteKit form/action
    approach and authentication model.
-   Configure secure cookies if sessions are used (`HttpOnly`, `Secure`
    in production, appropriate `SameSite`).
-   Add rate limiting only if justified by the app's exposure and
    hosting capabilities.

### 8.4 HTTP and deployment security

Review: - HTTPS. - Security headers. - Content Security Policy
compatibility with existing libraries. - CORS only where cross-origin
access is genuinely required. - No permissive wildcard CORS for private
APIs. - Safe error responses. - Dependency vulnerability checks.

------------------------------------------------------------------------

## 9. Phase 7 --- Netlify deployment

### 9.1 Adapter

Use the official `@sveltejs/adapter-netlify` adapter compatible with the
selected SvelteKit version.

Configure `svelte.config.js` according to the current official adapter
instructions. Do not manually invent adapter options.

### 9.2 Netlify build settings

Use the build command generated/recommended by the current SvelteKit
project setup, typically:

``` bash
npm run build
```

Use the adapter's expected output configuration. Do not force a generic
`dist` publish directory if the adapter manages deployment output.

The agent must verify the final build and deployment settings against
current Netlify documentation.

### 9.3 Environment variables

Set in Netlify: - `TURSO_DATABASE_URL` - `TURSO_AUTH_TOKEN` - Any
existing auth/session secrets actually required.

Set variables for the correct deploy contexts: - Production. - Deploy
previews. - Branch deploys, if used.

Do not use production credentials in untrusted preview deployments
unless the preview is private and the owner explicitly approves it.

### 9.4 Deploy process

1.  Push migration branch.
2.  Deploy a Netlify preview.
3.  Verify server functions are generated and database access works.
4.  Run smoke tests against preview.
5.  Confirm no secrets are present in client bundles or build logs.
6.  Apply production migrations deliberately.
7.  Deploy production.
8.  Verify core workflows and logs.
9.  Keep the previous deployment available for rollback.

### 9.5 Serverless considerations

-   Do not rely on in-memory state persisting between invocations.
-   Do not rely on local disk for durable data.
-   Avoid long-running tasks in request handlers.
-   Keep handlers within platform execution limits.
-   Reuse clients where supported, but do not assume an instance remains
    warm.
-   Avoid making multiple sequential database round trips where one
    query or transaction is enough.
-   Check current Netlify Functions runtime, region, limits, and
    free-plan allowances before release.

------------------------------------------------------------------------

## 10. Phase 8 --- Testing strategy

### 10.1 Unit tests

Test: - Money conversion and formatting. - Arithmetic and aggregation. -
Date/month boundaries. - Validation schemas. - Category/type rules. -
Budget calculations if present.

### 10.2 Database integration tests

Against a separate test database: - Insert transaction. - Read
transaction. - Update transaction. - Delete transaction. - Foreign-key
constraints. - Invalid category references. - Duplicate legacy IDs. -
Multi-step transaction rollback. - Query filters and ordering. -
Migration from an empty database.

Never run destructive integration tests against production.

### 10.3 End-to-end tests

Test all actual workflows found in the feature inventory, including: -
Initial dashboard load. - Navigation. - Add/edit/delete. - Filters and
search. - Monthly/yearly reports. - Category management. - Budget
management if present. - Empty states. - Invalid input. - Mobile
layout. - Refresh/deep-link behaviour. - Authentication and access
restrictions if applicable.

### 10.4 Regression checks

For a representative date range, compare old and new applications: -
Same transaction records. - Same displayed amounts. - Same monthly
totals. - Same category totals. - Same filter results. - Same date
behaviour. - Same report outputs.

### 10.5 Performance checks

Use the same device, network, route, and dataset for before/after
comparisons.

Measure: - Lighthouse performance and accessibility. - Initial page
load. - JavaScript transferred and parsed. - Largest Contentful Paint
(LCP). - Interaction to Next Paint (INP), where measurable. - Cumulative
Layout Shift (CLS). - API response time. - Database query time. -
Dashboard/report load time.

Do not optimize based on assumptions. Identify the slowest real
operation first.

------------------------------------------------------------------------

## 11. Phase 9 --- Cutover plan

Do not cut over until all acceptance criteria are met.

### 11.1 Pre-cutover checklist

-   [ ] Feature inventory complete.
-   [ ] All existing features implemented.
-   [ ] MongoDB backup/export verified.
-   [ ] Turso production database created.
-   [ ] Production schema migrations reviewed and applied.
-   [ ] Data imported.
-   [ ] Counts and financial totals reconciled.
-   [ ] All automated tests pass.
-   [ ] Preview deployment passes smoke tests.
-   [ ] Security review completed.
-   [ ] Environment variables configured.
-   [ ] No secrets in repository or browser bundle.
-   [ ] Rollback steps documented.
-   [ ] Previous application deployment remains available.

### 11.2 Cutover

For a personal app with low write volume:

1.  Announce/choose a short maintenance window.
2.  Stop writes to the old application, or otherwise ensure the source
    export is consistent.
3.  Take a final MongoDB backup/export.
4.  Run the final idempotent import.
5.  Run reconciliation again.
6.  Deploy/enable the new application.
7.  Verify read and write workflows.
8.  Keep MongoDB and the old deployment intact during the observation
    period.
9.  Only retire the old system after the owner confirms the new app is
    stable.

### 11.3 Rollback

If a critical issue occurs:

1.  Disable or revert the new deployment.
2.  Restore the previous Netlify deployment.
3.  Re-enable the old MongoDB-backed application.
4.  Preserve all Turso data and logs for investigation.
5.  If users entered data into the new app after cutover, export those
    writes and reconcile them before switching back. Never silently lose
    post-cutover transactions.

------------------------------------------------------------------------

## 12. Acceptance criteria

Migration is complete only when all applicable criteria pass.

### Functionality

-   [ ] Every existing feature in the inventory is implemented.
-   [ ] Existing workflows behave equivalently.
-   [ ] No unexpected visual redesign.
-   [ ] Responsive layout works on mobile and desktop.
-   [ ] Refresh and direct navigation work.

### Data

-   [ ] Every required MongoDB record is migrated.
-   [ ] Legacy IDs are traceable.
-   [ ] Financial totals reconcile exactly.
-   [ ] No duplicate imported records.
-   [ ] No orphaned references.
-   [ ] Date and currency behaviour is preserved.

### Architecture

-   [ ] SvelteKit is the application framework.
-   [ ] TypeScript is enabled and type checks pass.
-   [ ] Drizzle is the database access layer.
-   [ ] Turso is accessed only from server-side modules.
-   [ ] No durable data depends on Netlify local filesystem.
-   [ ] Production schema is managed with reviewed migrations.

### Security

-   [ ] No secrets in source control.
-   [ ] No Turso token in client bundles.
-   [ ] Server-side validation is present.
-   [ ] Access controls match the existing privacy model.
-   [ ] Errors do not reveal sensitive internals.

### Quality

-   [ ] Lint passes.
-   [ ] Type check passes.
-   [ ] Unit tests pass.
-   [ ] Integration tests pass.
-   [ ] End-to-end smoke tests pass.
-   [ ] Production build succeeds.
-   [ ] Netlify preview and production deployments work.

### Performance

-   [ ] Before/after metrics recorded.
-   [ ] No major regression in initial loading or interactions.
-   [ ] Unnecessary client-side JavaScript is minimized.
-   [ ] Database query count and latency are reasonable.
-   [ ] No claim of performance improvement without measurement.

------------------------------------------------------------------------

## 13. Suggested implementation sequence for the coding agent

Work in small, reviewable stages. Do not attempt a one-shot rewrite.

### Stage 1 --- Audit

Deliver: - `MIGRATION_INVENTORY.md` - Existing MongoDB schema/data
report - Existing route/component/API map - Baseline screenshots and
performance notes - Risks and unknowns

Stop and report if the data model or security model is unclear.

### Stage 2 --- Scaffold

-   Create SvelteKit TypeScript app.
-   Configure adapter-netlify.
-   Add minimal tooling.
-   Verify local development and production build.
-   Do not remove the old app yet.

### Stage 3 --- Database foundation

-   Create Turso development database.
-   Add Drizzle schema.
-   Generate and review migrations.
-   Add server-only DB client.
-   Add integration tests.

### Stage 4 --- Data migration tooling

-   Build MongoDB export/import scripts.
-   Make imports idempotent.
-   Add reconciliation report.
-   Test on development data.
-   Preserve source database.

### Stage 5 --- Shared domain logic

-   Implement money/date utilities.
-   Implement validation schemas.
-   Implement server-side services and queries.
-   Add unit and integration tests.

### Stage 6 --- UI migration

-   Rebuild layout and components.
-   Migrate every route and feature in the inventory.
-   Preserve styling and interactions.
-   Add end-to-end tests as each feature is completed.

### Stage 7 --- Preview deployment

-   Configure Netlify preview environment.
-   Deploy.
-   Test database connectivity and all workflows.
-   Check client bundle for secret leakage.

### Stage 8 --- Reconciliation and cutover

-   Run final data reconciliation.
-   Complete acceptance checklist.
-   Obtain owner approval.
-   Cut over using the controlled process.
-   Keep rollback path available.

### Stage 9 --- Cleanup

Only after stable production operation and owner approval: - Remove
obsolete MongoDB code and dependencies. - Remove obsolete environment
variables from deployment settings. - Update README and deployment
documentation. - Keep backup exports according to the owner's retention
preference. - Do not delete the old database until explicitly approved.

------------------------------------------------------------------------

## 14. Required deliverables from the coding agent

The agent must produce:

1.  `MIGRATION_INVENTORY.md` --- existing features and migration status.
2.  `ARCHITECTURE.md` --- final implemented architecture and data flow.
3.  `README.md` --- local development, environment setup, scripts, and
    deployment.
4.  `.env.example` --- variable names only.
5.  Drizzle schema and committed SQL migrations.
6.  MongoDB export/import scripts, if migration data is required.
7.  Data reconciliation script/report.
8.  Unit, integration, and end-to-end tests.
9.  Netlify configuration.
10. `ROLLBACK.md` --- exact rollback steps.
11. Final migration report including:
    -   Files/components/routes changed.
    -   Dependencies added/removed.
    -   Database schema changes.
    -   Data counts and reconciliation results.
    -   Test commands and results.
    -   Deployment status.
    -   Known limitations and remaining work.

The agent must not claim deployment, data migration, or testing
succeeded unless it actually ran and verified those steps.

------------------------------------------------------------------------

## 15. Official documentation to consult

Use current official documentation during implementation because
framework APIs, adapter settings, runtime limits, and provider free-tier
terms can change.

-   SvelteKit: https://svelte.dev/docs/kit
-   Svelte: https://svelte.dev/docs/svelte
-   SvelteKit project setup:
    https://svelte.dev/docs/kit/creating-a-project
-   Netlify SvelteKit guide:
    https://docs.netlify.com/build/frameworks/framework-setup-guides/sveltekit/
-   Netlify Functions:
    https://docs.netlify.com/build/functions/overview/
-   Turso documentation: https://docs.turso.tech/
-   Turso pricing: https://turso.tech/pricing
-   Drizzle ORM: https://orm.drizzle.team/docs/overview
-   Drizzle with Turso/libSQL:
    https://orm.drizzle.team/docs/connect-turso
-   libSQL client: https://docs.turso.tech/sdk/ts/quickstart

If a link or API has changed, follow the current official documentation
and record the adjustment in `ARCHITECTURE.md`. Do not rely on outdated
blog posts for deployment or database configuration.

------------------------------------------------------------------------

## 16. Initial instruction to the coding agent

**Start with Stage 1 only.**

Inspect the existing repository and produce `MIGRATION_INVENTORY.md`,
the MongoDB data-model report, the route/API map, and the baseline
notes. Do not modify or delete the existing application, database,
deployment, or environment configuration during the audit.

After the audit, present: - What the existing app actually contains. -
The proposed relational schema mapped to real MongoDB fields. - Features
that need special migration handling. - Security and deployment risks. -
Any unresolved questions that block a safe migration.

Wait for approval before proceeding to implementation or any production
data operation.
