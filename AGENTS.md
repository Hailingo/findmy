<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Project guide

## Commands

Package manager is **pnpm**; Node is pinned to **24.12.0** (`devEngines` in `package.json`; pnpm downloads it automatically, so `pnpm run` uses it regardless of the shell Node. `.nvmrc`/`.node-version` are for editors and nvm). No test runner is set up yet.

```bash
docker compose up -d     # local-only Postgres (see docker-compose.yml); copy .env.example -> .env first
pnpm dev                 # dev server
pnpm build               # production build (also typechecks)
pnpm lint                # ESLint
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

- **Database:** TypeORM with Postgres via `DATABASE_URL`. `getDb()` in `shared/db/data-source.ts` lazily initializes a `DataSource` cached on `globalThis` (avoids duplicate connections on dev hot reload). `synchronize` is on outside production. Entities must be registered in the `entities` array there. Decorators require `experimentalDecorators`/`emitDecoratorMetadata` in `tsconfig.json`, and `typeorm`/`pg`/`speakeasy` are listed in `serverExternalPackages` in `next.config.ts`.
- **`cacheComponents` is enabled** in `next.config.ts`, so route segment config like `export const runtime` is not allowed in route handlers.
- **2FA flow:** `app/api/2fa/route.ts` (speakeasy + qrcode; GET creates secret/QR, POST verifies) is consumed by `features/two-factor` using TanStack Query (fetching) and TanStack Form + zod (validation).
- **Styling:** Tailwind 4; use `cn()` from `shared/utils/cn` (clsx + tailwind-merge) for conditional classes. Prettier uses single quotes, 2-space indent, and sorts Tailwind classes via plugin.
- **Commits:** Conventional Commits, enforced by commitlint via a Husky `commit-msg` hook (`commitlint.config.mjs`). Husky installs itself on `pnpm install` (`prepare` script).
- **Pre-commit:** a Husky `pre-commit` hook runs lint-staged (`lint-staged.config.mjs`): `prettier --check` and `eslint --max-warnings=0` on staged files. It only checks, so fix with `pnpm format` / `pnpm lint --fix` and re-stage.
