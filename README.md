# Portfolio & Personal Blog

Full-stack portfolio and blog platform: a React 19 + TypeScript single-page app, an Express 5 + TypeScript REST API, and PostgreSQL through TypeORM migrations. The API runs as a Vercel serverless function, and the whole project ships with a **Nix development shell** so the toolchain (Node, pnpm, PostgreSQL, podman) is reproduced identically on every machine.

## Project Overview

- **Multi-language content**: English and Spanish rows side by side, selected with a `language` query parameter
- **Portfolio**: experiences, projects, contributions, certifications, tags, and a blog, all authored by one owner account
- **Single-request portfolio page**: `GET /users/:userId/portfolio` returns every section in one payload
- **Postgres-backed cache**: that payload is stored as a JSON snapshot per user + language for one hour, invalidated by the write endpoints
- **Authentication**: JWT access/refresh tokens in cookies, role/functionality based authorization, Google sign-in through Firebase
- **Theming**: Gruvbox (light/dark) and Catppuccin (mocha/latte) driven by CSS custom properties
- **Reproducible environment**: Nix shell and a Nix-built PostgreSQL container image

## Repository Layout

```
Portfolio/
├── back-end/    Express 5 + TypeScript API (pnpm)
├── front-end/   React 19 + TypeScript SPA (npm)
├── docs/        Architecture and endpoint documentation
├── nix/         Development shell and PostgreSQL image definitions
└── .githooks/   Pre-commit checks (front-end build, back-end lint + tests)
```

## Technology Stack

| Layer          | Stack                                                                                   |
| -------------- | --------------------------------------------------------------------------------------- |
| Front-end      | React 19.3, React Router 7.18, TypeScript 6, Vite 8.3, vanilla CSS custom properties     |
| Back-end       | Node.js, Express 5.2, TypeScript, TypeORM 1.1, hand-written validators, Multer  |
| Database       | PostgreSQL (managed on Vercel), TypeORM migrations, multilingual translation tables      |
| Storage        | Firebase Storage for article and profile images                                          |
| Security       | Helmet, CORS allow-list, `express-rate-limit` + `express-slow-down`, JWT, bcrypt         |
| Tooling        | pnpm (back-end), npm (front-end), Biome (back-end), ESLint (front-end), Jest + tsx       |

## Nix Development Environment

The flake exposes one shell plus a PostgreSQL image; there are no per-project shells.

| Output              | Purpose                                                                    |
| ------------------- | -------------------------------------------------------------------------- |
| `nix develop`       | Node.js, corepack (pnpm), PostgreSQL client, podman + podman-compose       |
| `nix build .#postgres` | Builds the `postgres-nix:latest` image used by the compose file         |

The shell exports `ENV_MODE=development`, `API_PORT=5678` and `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres`, which is the database the local stack uses.

```bash
# Build and start PostgreSQL in a container
nix build .#postgres
cd back-end && pnpm run db:up     # podman compose up -d (back-end/container-compose.yml)

# Or use any local PostgreSQL and point DATABASE_URL at it
```

Nix with flakes enabled is the only prerequisite ([installation guide](https://nixos.org/download.html)).

## Quick Start

```bash
git clone git@github.com:sergioia-dev/Portfolio.git
cd Portfolio

nix develop                       # Node, pnpm, podman, psql

# Database
nix build .#postgres
cd back-end
cp .env.example .env              # fill DATABASE_URL, JWT secrets, Firebase service account
pnpm install
pnpm run db:up                    # start PostgreSQL container
pnpm run migration:run            # create the schema
pnpm run seeds:run                # roles, functionalities, languages, exceptions, admin

pnpm run dev                      # API on http://localhost:5678

# Second terminal
cd front-end
npm install
cp .env.example .env              # VITE_API_URL, VITE_OWNER_ID
npm run dev                       # SPA on http://localhost:5173
```

Both apps require their environment files: the front-end refuses to boot when `VITE_API_URL` or `VITE_OWNER_ID` is missing.

### Access Points

- **Front-end**: <http://localhost:5173>
- **Back-end API**: <http://localhost:5678> (`API_PORT` in `.env`)

## Scripts

### Back-end (`back-end/`, pnpm)

| Command                   | Description                                             |
| ------------------------- | ------------------------------------------------------- |
| `pnpm run dev`            | Nodemon + ts-node against `src/index.ts`                |
| `pnpm run build`          | Compile TypeScript to `build/`                          |
| `pnpm run start`          | Run the compiled server                                 |
| `pnpm test`               | Biome check + Jest with coverage (the pre-commit gate)  |
| `pnpm run db:up`          | Start the PostgreSQL container                          |
| `pnpm run migration:run`  | Apply pending migrations                                |
| `pnpm run migration:show` | List applied and pending migrations                     |
| `pnpm run seeds:run`      | Seed roles, functionalities, languages, exceptions, admin |

### Front-end (`front-end/`, npm)

| Command           | Description                        |
| ----------------- | ---------------------------------- |
| `npm run dev`     | Vite dev server on port 5173       |
| `npm run build`   | `tsc -b` then Vite production build |
| `npm run preview` | Serve the production build         |
| `npm run lint`    | ESLint                             |

### Git Hooks

`npm run hooks` (or `pnpm run hooks`) points `core.hooksPath` at `.githooks/`. The pre-commit hook builds the front-end when it changed and runs the back-end lint + coverage suite when it changed.

## Configuration

### Back-End (`back-end/.env`)

| Variable                                    | Required | Description                                                          |
| ------------------------------------------- | -------- | -------------------------------------------------------------------- |
| `ENV_MODE`                                  | yes      | `development` or `production`                                        |
| `API_PORT`                                  | yes      | Local port (ignored on Vercel)                                       |
| `DATABASE_URL`                              | yes      | PostgreSQL URL; managed databases need `?sslmode=require`             |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`   | yes      | Token signing secrets                                                |
| `JWT_ACCESS_EXPIRATION`, `JWT_REFRESH_EXPIRATION` | yes | `15m`, `7d`                                                         |
| `FIREBASE_SERVICE_ACCOUNT`                  | yes      | Service account JSON, used for Google sign-in and uploads            |
| `FIREBASE_STORAGE_BUCKET`                   | yes      | Storage bucket name                                                  |
| `ALLOWED_ORIGINS`                           | yes      | Comma-separated allow-list for CORS and the write-request origin check |
| `COOKIE_DOMAIN`                             | no       | e.g. `.sergioia.dev` so the readable `permissions`/`username` cookies are shared with the front-end origin; unset means host-only cookies |

### Front-End (`front-end/.env`)

| Variable         | Description                                            |
| ---------------- | ------------------------------------------------------ |
| `VITE_API_URL`   | API base URL, e.g. `http://localhost:5678`             |
| `VITE_OWNER_ID`  | UUID of the owner account whose content the site renders |

## API

The API is stateless and cookie based. All endpoints are served under the API origin (`http://localhost:5678` locally, `https://api.sergioia.dev` in production).

| Group            | Endpoint(s)                                                                            |
| ---------------- | -------------------------------------------------------------------------------------- |
| Auth             | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`                   |
| Current user     | `GET /users/me`, `PATCH /users/me` (multipart), `DELETE /users/me`                        |
| Public profile   | `GET /users/:id`                                                                        |
| Portfolio page   | `GET /users/:userId/portfolio?language=` — every section in one payload                  |
| Sections         | `GET /users/:userId/portfolio/{experiences,projects,contributions,certifications,articles}` |
| One record       | `GET /users/:userId/portfolio/<section>/:id`                                            |
| Tags             | `GET /users/:userId/tags` (default page size 30)                                        |
| Article comments | `GET /users/:userId/portfolio/articles/:articleId/comments`                             |
| Administration   | `/users/administration/*` — search, roles, functionalities, deletions (admin only)       |
| Health           | `GET /` returns `{"status":"ok"}`                                                       |

Endpoint-level documentation lives in [`docs/back-end/`](./docs/back-end/), one directory per module.

### Portfolio Cache

`GET /users/:userId/portfolio` stores its response in `portfolio_cache` (`user_id`, `language`, `payload`, `created_at`) and serves it for one hour. Any successful `POST`/`PUT`/`PATCH`/`DELETE` under `/users/` invalidates the entries of the affected user; `/auth` and `/users/administration` are ignored. The window is the `PORTFOLIO_CACHE_TTL_MS` constant in [`back-end/src/shared/cache/portfolio_cache.ts`](./back-end/src/shared/cache/portfolio_cache.ts).

## Database

- **Engine**: PostgreSQL via TypeORM
- **Schema**: created and evolved by migrations only (`synchronize: false`)
- **Entities and migrations are imported explicitly** in [`back-end/src/shared/database/data-source.ts`](./back-end/src/shared/database/data-source.ts). Registering a new entity or migration there is mandatory: Vercel packs modules by static analysis, so glob-based discovery works locally but breaks the deployed function.

```bash
pnpm run migration:generate -- src/shared/database/migrations/<name>   # after an entity change
pnpm run migration:run
pnpm run migration:revert
```

Local development never runs migrations automatically: the CLI and `database/seeder/run.ts` do. The serverless entry runs `initialize()`, `runMigrations()` and the seeders once per cold start.

## Deployment

Both apps are deployed on Vercel:

- **API**: `back-end/` as project root, served by the single function in [`back-end/api/index.ts`](./back-end/api/index.ts) (rewritten by `back-end/vercel.json`), at `https://api.sergioia.dev`
- **Front-end**: `front-end/` as project root, static Vite build, at `https://www.sergioia.dev`

Full instructions, environment variables and cold-start behaviour: [`docs/back-end/DEPLOYMENT.md`](./docs/back-end/DEPLOYMENT.md).

> A crashed function answers before the CORS middleware runs, so a "missing `Access-Control-Allow-Origin`" error in the browser usually means the function itself failed. Check `GET /` for `{"status":"ok"}` before debugging CORS.

## Documentation

| Area           | Documents                                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------------------------- |
| Front-end      | [Architecture](./docs/front-end/ARCHITECTURE.md), [Components](./docs/front-end/COMPONENTS.md), [State management](./docs/front-end/STATE-MANAGEMENT.md), [Styling](./docs/front-end/STYLING-SYSTEM.md), [API integration](./docs/front-end/API-INTEGRATION.md) |
| Back-end       | [Features](./docs/back-end/FEATURES.md), [Deployment](./docs/back-end/DEPLOYMENT.md)                               |
| Auth           | [Endpoints](./docs/back-end/auth/AUTH-ENDPOINTS.md), [Technical specification](./docs/back-end/auth/TECHNICAL-SPECIFICATION.md) |
| Users          | [Endpoints](./docs/back-end/users/USER_ENDPOINTS.md), [Tables](./docs/back-end/users/USER_TABLES.md)               |
| Articles       | [Endpoints](./docs/back-end/articles/ARTICLES_ENDPOINTS.md), [Tables](./docs/back-end/articles/ARTICLES_TABLES.md) |
| Portfolio      | [Overview](./docs/back-end/portfolio/PORTFOLIO.md), [Summary endpoint](./docs/back-end/portfolio/SUMMARY/SUMMARY_ENDPOINTS.md) |
| Portfolio data | [Tags](./docs/back-end/portfolio/TAGS/), [Experiences](./docs/back-end/portfolio/EXPERIENCES/), [Projects](./docs/back-end/portfolio/PROJECTS/), [Contributions](./docs/back-end/portfolio/CONTRIBUTIONS/), [Certifications](./docs/back-end/portfolio/CERTIFICATIONS/) |
| Administration | [Administration endpoints](./docs/back-end/administration/ADMINISTRATION_ENDPOINTS.md)                             |
| Exceptions     | [Exception model](./docs/back-end/exceptions/Exceptions.md)                                                       |

## Security & Performance

- **Rate limiting**: 100 requests per 15 minutes per IP, with a progressive delay that starts after 50 requests
- **Origin check**: state-changing requests carrying a foreign `Origin` are rejected with `403 FORBIDDEN`
- **Input validation**: per-module validators for query parameters, bodies, and multipart uploads (256 KB image cap)
- **Security headers**: Helmet defaults plus HSTS on Vercel
- **Caching**: one-hour JSON snapshot cache for the portfolio page, plus `Cache-Control: public, max-age=60` on that response
- **Uploads**: images go to Firebase Storage; Vercel caps request bodies at 4.5 MB

## Current Tasks

- [ ] Make schemes (themes) for articles
- [ ] Add an "about this site" page
- [ ] Add a "was this useful" button to articles
- [ ] Implement full-text search for articles
- [ ] Persist tag reordering so the new order survives a reload
