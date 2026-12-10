<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project guide

## Commands

Package manager is **pnpm**; Node is pinned to **24.12.0** (`devEngines` in `package.json`; pnpm downloads it automatically, so `pnpm run` uses it regardless of the shell Node. `.nvmrc`/`.node-version` are for editors and nvm). Tests use **Vitest** (`pnpm test`; single file: `pnpm exec vitest run path/to/file.test.ts`). Tests are colocated as `*.test.ts` and mock the database, so they need no Postgres.

```bash
docker compose up -d     # local-only Postgres (see docker-compose.yml); copy .env.example -> .env first
pnpm dev                 # dev server
pnpm build               # production build (also typechecks)
pnpm lint                # ESLint
pnpm db:init             # create the tables in a NEW empty database (DATABASE_URL=... pnpm db:init); refuses if tables exist
pnpm db:migrate          # apply pending migrations to an existing database (DATABASE_URL=... pnpm db:migrate)
pnpm format              # Prettier write; `pnpm format:check` to verify
npx tsc --noEmit         # typecheck only
```

## Architecture

Next.js (App Router) full-stack app: UI and backend route handlers live in one project. `@/*` maps to `src/*`.

Code is organized in layers under `src/`, and **a layer may only import from layers to its left**:

`shared` → `ui` → `features` → `app`

- `shared/` — utils (`cn`), types, and infrastructure: TypeORM `data-source.ts` + entities, the React Query provider.
- `ui/` — shared presentational components.
- `features/<name>/` — feature modules (components, logic). Expose a public API via the feature's `index.ts`; import features through it.
- `app/` — routes and API route handlers only; compose features here.

This is enforced by `no-restricted-imports` rules in `eslint.config.mjs`, so violations fail `pnpm lint`.

### Things that span files

- **Database:** TypeORM with Postgres via `DATABASE_URL`. `getDb()` in `shared/db/data-source.ts` initializes a `DataSource` cached on `globalThis` (avoids duplicate connections on dev hot reload); `src/instrumentation.ts` calls it once at server start in development only, so `[db] connected` / `[db] not connected` is logged immediately (Next reads that file only at startup, so restart `pnpm dev` after changing it). **Connections are scarce in production:** parallel requests share one connection attempt (`dbReady`), and the pool is capped at 1 per instance in production (`DB_POOL_MAX` overrides it), because hosted databases limit connections per user and every serverless instance has its own pool. Production also closes each connection after one use (`maxUses: 1`): a suspended instance cannot run the idle timer, so a kept connection stays open and eats the limit. This costs a new connection per query, and bursts above the database's limit can still fail; a connection pooler or a bigger plan is the lasting fix (`data-source.test.ts` and `pool-release.test.ts` guard this). **Look entities up by table name, never by class or class name** (`getRepository<User>(TABLES.users)`, with `import type` for the class; names live in `shared/db/tables.ts` and are shared with the `@Entity` decorators). The instrumentation hook and route handlers are bundled separately, each with its own entity classes, and production builds minify class names, so lookups by class or name fail with `EntityMetadataNotFoundError` (`entities.test.ts` guards this). **Schema changes:** development uses `synchronize` (the tables follow the entities, and a fresh database is created with `pnpm db:init`); production never synchronizes and instead runs the migrations in `shared/db/migrations/` automatically on connect (`migrationsRun`, recorded in TypeORM's `migrations` table). **Every entity change needs a matching migration**: add a class with an explicit `name` ending in a 13-digit timestamp (class names are minified in production, and a bad name breaks every request; `migrations.test.ts` guards this), make its SQL idempotent (`IF NOT EXISTS`), and list it in `migrations/index.ts`. Migrations only alter existing databases; they cannot create the first tables, so use `pnpm db:init` for a new database (it records the migrations as already applied) and `pnpm db:migrate` to apply pending ones without waiting for a deploy (`scripts/db-*.ts`, run with tsx, which reads `.env` unless `DATABASE_URL` is passed inline). Entities must be registered in the `entities` array there. Decorators require `experimentalDecorators`/`emitDecoratorMetadata` in `tsconfig.json`, and `typeorm`/`pg`/`speakeasy` are listed in `serverExternalPackages` in `next.config.ts`.
- **`cacheComponents` is enabled** in `next.config.ts`, so route segment config like `export const runtime` is not allowed in route handlers.
- **What the app is:** a single-page personal finance manager. Left: add form plus a lazily loaded (50 per page, keyset cursor `date|id`) list of incomes/expenses. Right: stats (filter by year/month/category) and the category list. Each `features/*` folder keeps its own `schemas.ts` (zod, shared by form and API), `server/` (service code used only by route handlers), `components/` and `hooks/`.
- **Auth:** email + password + mandatory TOTP. Sign-up creates an unconfirmed user and returns a QR; the first successful sign-in with a valid code confirms 2FA (`features/auth/server/auth-service.ts`). Three failed sign-ins (wrong password or code) lock the account for 24 hours. Sessions are rows in `sessions` (SHA-256 of an httpOnly cookie token), handled in `shared/auth/session.ts`; route handlers call `requireUser()` and are wrapped with `handle()` from `shared/utils/api.ts`, which maps auth/zod errors to 401/400.
- **Categories are per user and optional on a transaction.** Deleting a category sets `transactions.categoryId` to null (`ON DELETE SET NULL`); stats show those as "Uncategorized".
- **Transactions** can be added, edited (`PUT /api/transactions/[id]`, which replaces every field, with the same budget/category rules as creating one; the row turns into the same form) and deleted. Both only match rows owned by the signed-in user, so another user's id returns 404.
- **Budgets** (`features/budgets`) are monthly spending limits: a goal, a priority (`required` / `maybe` / `optional`, listed in that order), an amount and an optional category (none = all expenses). Progress is computed in SQL as that month's expenses vs the amount (`budgets-service.ts`), shown with year/month pickers; changing transactions or categories invalidates the `['budgets']` query. Deleting a category deletes its budgets (`ON DELETE CASCADE`). Budgets can be edited (`PUT /api/budgets/[id]`, which replaces every field) and deleted. An expense can be attached to a budget (`transactions.budgetId`, expenses only; `ON DELETE SET NULL`): an attached expense counts only toward its own budget, an unattached one counts toward every budget whose category matches (`PROGRESS_SQL`). The expense forecast (`forecast.ts`, `GET /api/budgets/forecast`) adds budgets up by priority into running totals (each budget counts as its limit, or its spending if higher) and compares them with the month's income; budgets are separate line items, so overlapping ones add up. Adding an entity needs a `pnpm dev` restart, since the `DataSource` is cached on `globalThis`.
- **Local env:** `.env` (git-ignored, copy of `.env.example`) holds `DATABASE_URL`; agents cannot write it, and a missing value makes `getDb()` log `[db] not connected` and throw.
- **Styling:** Tailwind 4; use `cn()` from `shared/utils/cn` (clsx + tailwind-merge) for conditional classes. Prettier uses single quotes, 2-space indent, and sorts Tailwind classes via plugin.
- **Commits:** Conventional Commits, enforced by commitlint via a Husky `commit-msg` hook (`commitlint.config.mjs`). Husky installs itself on `pnpm install` (`prepare` script).
- **Pre-commit:** a Husky `pre-commit` hook runs lint-staged (`lint-staged.config.mjs`): `prettier --check` and `eslint --max-warnings=0` on staged files. It only checks, so fix with `pnpm format` / `pnpm lint --fix` and re-stage.
