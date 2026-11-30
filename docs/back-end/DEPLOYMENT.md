# Back-End Deployment (Vercel)

The API runs as a single serverless function defined in `back-end/api/index.ts`.

## Vercel project settings

- **Root Directory**: `back-end`
- **Framework preset**: Other (no build command needed; `api/**` is compiled by Vercel)
- **Environment variables** (Production + Preview), all required:
  - `ENV_MODE`, `API_PORT` (any value, Vercel ignores it), `DATABASE_URL`
  - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRATION`, `JWT_REFRESH_EXPIRATION`
  - `FIREBASE_SERVICE_ACCOUNT`, `FIREBASE_STORAGE_BUCKET`
  - `ALLOWED_ORIGINS` (comma separated, must include the front-end origin)
- `COOKIE_DOMAIN` (optional): set to `.sergioia.dev` when the API lives on a subdomain, so the readable `permissions`/`username` cookies are shared with the front-end origin. Leave unset for host-only cookies.
- `DATABASE_URL` for a managed Postgres must carry `?sslmode=require`.

## Startup sequence

Every cold start runs, once per instance: `dataSource.initialize()` → `runMigrations()` → seeders (providers, functionalities, roles, languages, exceptions, admin). All steps are idempotent, so repeated deployments only apply what is missing. If any step fails the response is `500 {"code":"DATABASE_UNAVAILABLE"}`, and the reason is logged as `!!! Error preparing database :`.

Entities and migrations are imported explicitly in `back-end/src/shared/database/data-source.ts`; a new entity or migration file must be added to those arrays.

## Limits

- Request bodies are capped at 4.5 MB by Vercel, which is below the 10 MB accepted by the upload endpoints. Large files need object storage (Firebase) instead of direct uploads.
