# Portfolio Summary Endpoints - Specification

## Conventions

- **Content type:** `application/json` for both request and response.
- **Auth:** none. Every section is public and only exposes entries the owner published.
- **All error responses** return a body like `{ "code": "MSG-N", "message": "..." }`.
- See the [module conventions](./../EXPERIENCES/EXPERIENCES_ENDPOINTS.md#conventions).

## 1. Get the portfolio of a user

**Purpose:** Retrieve everything the portfolio page renders in a single request: user profile, tags, experiences, projects, contributions, certifications and the latest articles.
**Method/Path:** `GET /users/{userId}/portfolio`

### Query parameters

| Field | Type | Rules |
|---|---|---|
| `language` | string | **required**; must exist in the database (`MSG-6` `LANGUAGE_NOT_FOUND` when unknown, `MISSING_FIELD` when absent) |

Each section applies fixed defaults, so no other parameter is accepted:

| Section | Sort | Limit | Extra filters |
|---|---|---|---|
| `tags` | `order` | `30` | `filterable=true`, `image=true`, `docs=true` |
| `experiences` | `start_date_desc` | `20` | — |
| `projects` | `order_asc` | `20` | — |
| `contributions` | `title_asc` | `20` | — |
| `certifications` | `order` | `20` | — |
| `articles` | `updated_at_desc` | `3` | — |

```
curl "http://localhost:5678/users/{userId}/portfolio?language=English"
```

### Success

- **`200 OK`** — `Cache-Control: public, max-age=60`.

```json
{
  "user": { "id": "…", "email": "…", "information": { "…": "…" } },
  "tags": [{ "id": "…", "name": "React", "filterable": true, "image_url": null, "docs_url": null, "order": 1 }],
  "experiences": [{ "id": "…", "translation": { "language": "English", "title": "…" } }],
  "projects": [{ "id": "…", "translation": { "language": "English", "title": "…" } }],
  "contributions": [{ "id": "…", "translation": { "language": "English", "title": "…" } }],
  "certifications": [{ "id": "…", "document_url": "…", "translation": { "language": "English", "title": "…" } }],
  "articles": [{ "id": "…", "image_url": null, "tags": [], "translation": { "language": "English", "title": "…", "description": "…", "updated_at": "…" } }],
  "meta": { "language": "English" }
}
```

Every item has the exact shape documented by its own section (`[Tags](../TAGS/TAGS_ENDPOINTS.md)`, `[Experiences](../EXPERIENCES/EXPERIENCES_ENDPOINTS.md)`, `[Projects](../PROJECTS/PROJECTS_ENDPOINTS.md)`, `[Contributions](../CONTRIBUTIONS/CONTRIBUTIONS_ENDPOINTS.md)`, `[Certifications](../CERTIFICATIONS/CERTIFICATIONS_ENDPOINTS.md)`, articles in `docs/back-end/articles/`).

Sections with no rows return `[]`; a user without a profile for the requested language still answers `200` with empty lists.

### Errors

| Status | Code | When |
|---|---|---|
| `400` | `MISSING_FIELD` | `language` is absent or empty (checked after the user) |
| `400` | `MSG-6` | `language` does not exist in the database |
| `400` | `INVALID_USER_ID` | `userId` is not a well-formed user id |
| `404` | `MSG-4` | `userId` does not exist |
| `500` | `INTERNAL_SERVER_ERROR` | unexpected failure |

## Caching

Each `(user, language)` pair is stored for one hour in the `portfolio_cache` table (`payload` holds the full response body). A request that finds a fresh row answers without touching the portfolio tables.

`back-end/src/shared/cache/portfolio_cache_invalidation.ts` runs on every request: after a successful (`< 400`) `POST`, `PUT`, `PATCH` or `DELETE` whose path starts with `/users/`, it drops every cached language of that user. `/users/me` is resolved through the authenticated session. Writes that only touch other resources (`/auth`, `/users/administration`) and failed writes leave the cache alone.

The table is created by `1796400000000-CreatePortfolioCache.ts` and cleaned by the `ON DELETE CASCADE` of `users`. Setting `PORTFOLIO_CACHE_TTL_MS` lower in `back-end/src/shared/cache/portfolio_cache.ts` shortens the window.
