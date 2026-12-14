# portfolio

The personal portfolio of Leonardo Sarmento, live at **https://leosarmento.com** (API at `https://api.leosarmento.com`).

The site is a **mail inbox**: each post is an e-mail, projects and the résumé are folders, and the only account is the author's. It is available in Portuguese (default), English (`/en`) and Chinese (`/zh`).

## Stack

- **TanStack Start** (React, TanStack Router, Query, Charts) with Tailwind CSS and shared shadcn/ui primitives in `packages/ui`
- **Hono + tRPC** server on **Cloudflare Workers**, **Drizzle** over **Cloudflare D1**, **R2** for attachments
- **Better Auth** for the author's sign-in (one author, sign-up closed by default)
- **Alchemy** to provision and deploy everything to Cloudflare; **Varlock** for typed environment schemas
- **Vite+** (build, test, lint, format) and **Oxlint**
- **evlog** for structured logs, with Axiom as an optional sink

## What is in it

- **Public site:** posts with filters, archive, search, projects, About, résumé, contact form, an Instagram feed and GitHub profile sync, three languages, dark and light themes.
- **Author area** (signed in): panel, post editor with drafts and attachments, messages, settings and **analytics**.
- **Analytics** are the site's own and anonymous: no cookies, no third-party script, no IP stored. Charts (audience per day, typical week, devices, read-to-the-end, screen speed) are drawn with TanStack Charts.
- **SEO and GEO:** per-page description and Open Graph card, JSON-LD (Person, WebSite, BlogPosting), `hreflang`, a dynamic `sitemap.xml`, `llms.txt` and `robots.txt`.

## Repository layout

```
portfolio/
├── apps/
│   ├── web/        # Frontend and SSR (TanStack Start): routes, components, i18n, content
│   ├── server/     # API Worker (Hono + tRPC), cron jobs
│   └── fumadocs/   # Project documentation (Portuguese and English)
├── packages/
│   ├── api/        # tRPC routers, services and schemas
│   ├── auth/       # Better Auth configuration and sign-up policy
│   ├── db/         # Drizzle schema and migrations (D1)
│   ├── form/       # Shared form components
│   ├── ui/         # shadcn/ui primitives and design tokens
│   ├── infra/      # Alchemy stack (alchemy.run.ts)
│   └── config/     # Shared TypeScript config
├── scripts/        # Proofs (prove-*.mjs), post import, production check
└── proof/          # Screenshots produced by the proofs
```

Content lives in `apps/web/src/content` (`posts/`, `projects/`, `covers/`); the About page text is in `apps/web/src/lib/about*.ts`.

## Getting started

```bash
pnpm install        # also generates the typed env files with Varlock
pnpm run dev        # web, server and local Cloudflare simulators via Alchemy
```

- Web: <http://localhost:3001>, API: <http://localhost:3000>
- Documentation site: `pnpm run docs:dev` (<http://localhost:4000>)
- Only the web app, without the server: `pnpm run web:dev`

Seed the local database with the Markdown posts after `pnpm dev` has applied the migrations:

```bash
node scripts/seed-posts.mjs
```

### Database

D1 (SQLite) with Drizzle. Runtime access uses the `DB` binding declared in `packages/infra/alchemy.run.ts`; Alchemy applies the migrations on deploy. After changing the schema in `packages/db`:

```bash
pnpm run db:generate
```

### Environment

Each app owns its schema in `.env.schema` (`apps/web`, `apps/server`, `packages/db`); `pnpm run env:generate` regenerates `src/env.ts`. Commit schemas, keep values in ignored `.env` files or in the deployment platform.

| Variable | Where | Meaning |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | server | Secret that signs sessions |
| `CORS_ORIGIN` | server | Exact origin of the web app (`https://leosarmento.com`) |
| `AUTHOR_EMAIL` | server | The only e-mail allowed to create the account |
| `ALLOW_SIGNUP` | server | `true` only while creating the author's account; default `false` |
| `INSTAGRAM_ACCESS_TOKEN` | server | First long-lived token of the Instagram feed (renewed by the cron) |
| `GITHUB_TOKEN` | server | Optional, no scopes: avoids the anonymous GitHub rate limit |
| `VITE_SERVER_URL` | web | Public URL of the API (filled by Alchemy) |
| `AXIOM_*` | both | Optional log sink, only used with `AXIOM=on` at deploy |

Node tools that read Varlock must run from the owning app directory. Bun's automatic env loading is disabled in `bunfig.toml`.

## Deploying

Everything goes through Alchemy (`packages/infra`). Configure the Cloudflare profile once with `cd packages/infra && pnpm exec alchemy profile edit`. Deploys are staged; the default is a personal `dev_<username>` stage.

Production:

```bash
cd packages/infra
CORS_ORIGIN=https://leosarmento.com PORTFOLIO_DOMAINS=on \
  pnpm exec alchemy deploy --stage production --yes
```

- `PORTFOLIO_DOMAINS=on` attaches `leosarmento.com` (with a `www` redirect) and `api.leosarmento.com`. Leave it out for other stages. On production always pass it, or a deploy without the domains may detach them.
- `AXIOM=on` ships logs to Axiom (needs an Axiom profile); without it logs stay in Cloudflare (`pnpm exec alchemy logs --stage production -r web`).
- The Cloudflare zone must not hold other DNS records for the apex or `www`.

### Continuous delivery

`.github/workflows`: pull requests to `main` run the quality gate (`ci.yml` → `_ci.yml`: types, build, tests); a push to `main` (or "Run workflow" on `cd.yml`) runs the gate and then `alchemy deploy --stage production`. The deploy job uses the GitHub Environment **Production**:

| Kind | Name | What |
| --- | --- | --- |
| secret | `CLOUDFLARE_API_TOKEN` | Account API token that can edit Workers, D1, R2, DNS and routes of the zone (create it in the Cloudflare dashboard; the local OAuth profile is not usable in CI) |
| secret | `BETTER_AUTH_SECRET`, `AUTHOR_EMAIL` | as in `apps/server/.env` |
| secret | `INSTAGRAM_ACCESS_TOKEN` | optional first Instagram token |
| variable | `CLOUDFLARE_ACCOUNT_ID`, `CORS_ORIGIN` | the account and `https://leosarmento.com` |

`PORTFOLIO_DOMAINS=on` is set by the workflow. Add required reviewers to the Environment if a deploy should wait for approval.

### Creating the author's account

1. Set `AUTHOR_EMAIL` in `apps/server/.env` and deploy with `ALLOW_SIGNUP=true`.
2. Sign up once with that e-mail (`/login?cadastro`).
3. Deploy again without `ALLOW_SIGNUP`: sign-up is refused for everyone from then on.

### Importing posts into production

`scripts/import-posts.mjs` sends the Markdown posts through the same API as the editor (it never overwrites a post that already exists, so edits made in the editor are safe). Credentials come from the environment only; see the header of the script.

### Worker limits

The web Worker runs on the free plan's few milliseconds of CPU per request. To stay under it, code colouring in posts runs in the browser and public pages are kept at the edge for 2 minutes (`apps/web/src/server.ts`, `lib/edge-cache.ts`). A burst of pages not yet cached right after a deploy can still fail once; the Workers Paid plan removes the limit.

## Checking the work

```bash
pnpm run check-types     # build + TypeScript, every package
pnpm run test            # unit tests
pnpm run check           # oxlint + oxfmt
node scripts/check-producao.mjs                      # the production checklist, over HTTP
CHECK_EMAIL=… CHECK_PASSWORD=… node scripts/check-producao.mjs   # also sign-in, cookies, sign-out
```

`scripts/prove-*.mjs` run a flow against the real local stack with a headless Edge and write screenshots to `proof/` (set `EDGE_PATH` if Edge is elsewhere). Open the screenshots before calling a change done. `/design/graficos` shows every analytics chart with made-up data, for checking phones and desktops.

## Documentation

The `apps/fumadocs` site (run it with `pnpm run docs:dev`) holds the decisions (ADRs), architecture, product, patterns and guides:

- `arquitetura`: apps and packages, data and auth, infrastructure, content
- `decisoes`: why each choice was made
- `padroes`: code, API, database, auth and UI rules; TanStack rules, the production checklist (`padroes/tanstack/producao`) and the charts guide (`padroes/tanstack/graficos`)
- `produto` and `guias`: requirements, screens, flows, workflow

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm run dev` | Everything in development |
| `pnpm run web:dev` / `web:build` | The web app alone |
| `pnpm run server:build` | Builds the API Worker |
| `pnpm run build` / `check-types` / `test` | Every workspace package |
| `pnpm run docs:dev` / `docs:build` | The documentation site |
| `pnpm run db:generate` | Generates Drizzle migrations |
| `pnpm run deploy` / `destroy` | Alchemy deploy and teardown (default stage) |
| `pnpm run env:generate` | Regenerates the typed env files |
| `pnpm run check` / `lint` / `format` | Oxlint and Oxfmt |
| `pnpm run staged` / `hooks:setup` | Vite+ checks on staged files and native Git hooks |

## UI

Design tokens and global styles are in `packages/ui/src/styles/globals.css`; shared primitives in `packages/ui/src/components`. Add more shadcn primitives with `npx shadcn@latest add <name> -c packages/ui`, or app-specific blocks by running the CLI from `apps/web`. Import them as `@portfolio/ui/components/<name>`.

---

Built on [Better-T-Stack](https://github.com/AmanVarshney01/create-better-t-stack).
