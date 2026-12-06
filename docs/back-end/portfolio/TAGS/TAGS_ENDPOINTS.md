## 1. Create a Tag

**Purpose:** Create a new tag owned by the caller's account. Requires the feature `PORTFOLIO_CREATE`. Tag names are unique **per user, case‑insensitively**.
**Method/Path:** `POST /portfolio/tags`

**Content type:** `multipart/form-data` (not `application/json`) — the request carries an optional image part. This is a documented exception to the Conventions section; other endpoints in the module remain JSON.

### Request parts


| Part | Type | Rules |
|---|---|---|
| `name` | text field | **required**; 1–50 characters after trim; unique per user, case‑insensitive |
| `filterable` | text field | **optional**; literal `true` or `false`; **default `true`** when omitted. Any other value → `INVALID_FIELD` |
| `order` | text field | **optional**; integer `1 … n+1`, where `n` is the caller's current tag count. Omitted → the tag is appended as `n+1`. Given `k` → the tag takes slot `k` and every tag at `>= k` shifts up by one, keeping the sequence contiguous. Any other value → `INVALID_FIELD` |
| `docs_url` | text field | **optional**; absolute URL (must include a host, e.g. `https://docs.example.com/javascript`), 1–2048 characters after trim. An empty value stores `null`. Any other value → `INVALID_FIELD` |
| `image` | file | **optional**; must be SVG by magic bytes (`<svg` / `<?xml` … `<svg`), max 256 KB. Sanitized server‑side before persisting |

**multipart example**

```
--boundary
Content-Disposition: form-data; name="name"

javascript
--boundary
Content-Disposition: form-data; name="filterable"

true
--boundary
Content-Disposition: form-data; name="docs_url"

https://docs.example.com/javascript
--boundary
Content-Disposition: form-data; name="image"; filename="js.svg"
Content-Type: image/svg+xml

<svg xmlns="http://www.w3.org/2000/svg">…</svg>
--boundary--
```

### Success

- **`201 Created`**

```json
{
  "id": "b41e...",
  "name": "javascript",
  "filterable": true,
  "docs_url": null,
  "image_url": null,
  "order": 3
}
```

`image_url` is derived from `img_path` at read time (`null` when no image). The client never sees the storage path. `docs_url` is stored as sent and returned verbatim (`null` when omitted or emptied).

### Errors

Evaluated in this order; the first failure is returned.

| Code | HTTP | Condition |
|---|---:|---|
| `UNAUTHORIZED` | `401` | Missing/invalid `accessToken`, or token does not resolve to the account owner |
| `MSG-5` | `403` | Authenticated user does not have the `PORTFOLIO_CREATE` feature |
| `UNSUPPORTED_MEDIA_TYPE` | `415` | `Content-Type` is not `multipart/form-data` |
| `MISSING_FIELD` | `400` | `name` absent, or present as an empty/whitespace‑only value |
| `INVALID_NAME` | `400` | `name` exceeds 50 characters after trim, or contains control characters |
| `INVALID_FIELD` | `400` | `filterable` present but not the literal `true` / `false`; `order` present but not an integer in `1 … n+1`; or `docs_url` present but not an absolute URL of at most 2048 characters |
| `INVALID_FORMAT` | `400` | `image` not svg |
| `MSG-13` | `409` | A tag named `name` already exists **for this user** (case‑insensitive) — also returned when the DB unique index rejects the insert |


## 2. Update a Tag

**Purpose:** Fully replace the mutable state of an existing tag owned by the caller's account. Requires the feature `PORTFOLIO_UPDATE`. Tag names remain unique **per user, case‑insensitively**, excluding the tag itself.
**Method/Path:** `PUT /portfolio/tags/{id}`

**Content type:** `multipart/form-data` (not `application/json`) — the request may carry an image file. Same documented exception to the Conventions section as Create.

**Storage model (unchanged from Create):** the client never sends a URL or a path. It uploads the file; the backend validates, sanitizes, stores it, and regenerates `img_path`. `img_path` is server‑generated only. A public URL, if exposed, is derived at read time from `img_path`.

when the image is replace the old one must remove/overriden

### Path parameters

| Name | Required | Rules |
|---|---|---|
| `id` | **yes** | Tag identifier. Must be well-formed. |


### Request parts

| Part | Type | Rules |
|---|---|---|
| `name` | text field | **required**; 1–50 characters after trim; unique per user, case‑insensitive, excluding this tag |
| `filterable` | text field | **required** (no default on PUT — see note); literal `true` or `false`. Any other value → `INVALID_FIELD` |
| `order` | text field | **optional**; integer `1 … n`, where `n` is the caller's current tag count. Omitted → the tag keeps its current number. Given a different `k` → the tag moves to slot `k` and the rest renumber, keeping the sequence contiguous. Any other value → `INVALID_FIELD` |
| `docs_url` | text field | **optional**; absolute URL (must include a host), 1–2048 characters after trim. **PUT replaces the stored state**: an omitted or empty part clears it to `null`. Any other value → `INVALID_FIELD` |
| `image` | file | **optional**; SVG by magic bytes (`<svg` / `<?xml` … `<svg`), max 256 KB; sanitized server‑side before persisting. If present → **replaces** the current image |


**multipart example** (rename + toggle `filterable`, keep existing image)

```
--boundary
Content-Disposition: form-data; name="name"

typescript
--boundary
Content-Disposition: form-data; name="filterable"

false
--boundary
Content-Disposition: form-data; name="docs_url"

https://docs.example.com/typescript
--boundary--
```

**multipart example** (replace image)

```
--boundary
Content-Disposition: form-data; name="name"

javascript
--boundary
Content-Disposition: form-data; name="filterable"

true
--boundary
Content-Disposition: form-data; name="image"; filename="js.svg"
Content-Type: image/svg+xml

<svg xmlns="http://www.w3.org/2000/svg">…</svg>
--boundary--
```

### Success

- **`200 OK`** .

### Errors

Evaluated in this order; the first failure is returned.

| Code | HTTP | Condition |
|---|---:|---|
| `UNAUTHORIZED` | `401` | Missing/invalid `accessToken`, or token does not resolve to the account owner |
| `MSG-5` | `403` | Authenticated user does not have the `PORTFOLIO_UPDATE` feature |
| `INVALID_ID` | `400` | `{id}` is not a well-formed identifier |
| `MSG-14` | `404` | Tag `{id}` does not exist, is soft‑deleted, or is not owned by the caller |
| `MSG-11` | `412` | `If-Match` supplied and does not match the current `updated_at` (concurrent modification) |
| `UNSUPPORTED_MEDIA_TYPE` | `415` | `Content-Type` is not `multipart/form-data` |
| `MISSING_FIELD` | `400` | `name` or `filterable` absent, or `name` present as empty/whitespace‑only |
| `INVALID_NAME` | `400` | `name` exceeds 50 characters after trim, or contains control characters |
| `INVALID_FIELD` | `400` | `filterable` present but not the literal `true`/`false`; `order` present but not an integer in `1 … n`; `docs_url` present but not an absolute URL of at most 2048 characters; `remove_image` present but not `true`/`false`; or `image` and `remove_image=true` supplied together |
| `INVALID_FORMAT` | `400` | `image` part is not a valid SVG |
| `MSG-13` | `409` | Renaming would collide with another tag owned by the same user (case‑insensitive) — also returned when the DB unique index rejects the update |


## 3. Delete a Tag

**Purpose:** Delete an existing tag owned by the caller's account. Requires the feature `PORTFOLIO_DELETE`.
**Method/Path:** `DELETE /portfolio/tags/{id}`

**Semantics:** **hard delete.** The row is removed from the table. The name is freed immediately, so a new tag with the same name can be created right after. No request body is expected — any body sent is ignored.

**Associations:** if the tag is attached to any other table the tag cannot be deleted until free 

**Repeat calls:** a second `DELETE` on the same `id` returns `404 MSG-14` — the row is gone. Clients that need retry semantics should treat `404` on a delete they've already issued as success.

### Path parameters

| Name | Required | Rules |
|---|---|---|
| `id` | **yes** | Tag identifier. Must be well-formed. |

### Success

- **`204 No Content`** — empty body.

### Errors

Evaluated in this order; the first failure is returned.

| Code | HTTP | Condition |
|---|---:|---|
| `UNAUTHORIZED` | `401` | Missing/invalid `accessToken`, or token does not resolve to the account owner |
| `MSG-5` | `403` | Authenticated user does not have the `PORTFOLIO_DELETE` feature |
| `INVALID_ID` | `400` | `{id}` is not a well-formed identifier |
| `MSG-14` | `404` | Tag `{id}` does not exist, or is not owned by the caller |
| `MSG-15` | `406` | Tag `{id}` does not exist, or is not owned by the caller |


## 4. List Tags

**Purpose:** Publicly list the tags of a given user, optionally restricted by `filterable`, `image` and `docs`. **No authentication, no feature check** — the portfolio owner is identified in the path, not by the session. This is the same access model as `GET /users/{userId}/portfolio/experiences`.
**Method/Path:** `GET /users/{userId}/tags`

**Semantics:** returns every tag owned by the user in the path. Tags are **hard‑deleted** (no `deleted_at` on the table), so "every tag" is simply "every row where `user_id = {userId}`". Ordering is by `tag_order ASC, name ASC`, so the profile grid and the public portfolio share the same visible order and pagination is stable. Tags of a soft‑deleted user are excluded (the user lookup fails → `404 MSG-4`).

**The three switches are opt‑in filters, not booleans with a default.** Only the literal `true` restricts the result; `false` and absence both mean "no restriction" (the two are indistinguishable in the result and in `meta`). `filterable` does not filter by a stored value, it selects *which* tags are returned: `filterable=true` keeps only rows whose `filterable` column is `TRUE`; `filterable=false` keeps every tag of the user regardless of that column.

### Path parameters

| Name | Required | Rules |
|---|---|---|
| `userId` | **yes** | Identifier of the user whose tags are being read. Must be well-formed. Unknown or soft‑deleted user → `404 MSG-4`. |

### Query parameters

| Name | Required | Rules |
|---|---|---|
| `filterable` | no | `true` → only tags with `filterable = TRUE`; `false` or omitted → every tag of the user, whatever its `filterable` value. Any other value → `INVALID_QUERY_PARAM`. |
| `image` | no | `true` → only tags that have an image; `false` or omitted → no restriction. Any other value → `INVALID_QUERY_PARAM`. |
| `docs` | no | `true` → only tags whose `docs_url` is not `null`; `false` or omitted → no restriction. Any other value → `INVALID_QUERY_PARAM`. |
| `limit` | no | Page size, integer `1..100`. Default `30`. |
| `page` | no | 1‑based page number, integer `≥ 1`. Default `1`. |

### Success

- **`200 OK`**

```json
{
  "items": [
    {
      "id": "b41e...",
      "name": "javascript",
      "filterable": true,
      "docs_url": "https://docs.example.com/javascript",
      "image_url": "https://cdn.example.com/tags/b41e.svg",
      "order": 1
    },
    {
      "id": "c7d2...",
      "name": "backend",
      "filterable": false,
      "docs_url": null,
      "image_url": null,
      "order": 2
    }
  ],
  "meta": {
    "filterable": null,
    "image": null,
    "docs": null,
    "page": 1,
    "limit": 30,
    "total": 2,
    "total_pages": 1,
  }
}
```
### Response headers

| Header | Notes |
|---|---|
| `Cache-Control` | `private, no-store` — owner-scoped rows; only the portfolio summary is publicly cacheable. |

### Errors

Evaluated in this order; the first failure is returned.

| Code | HTTP | Condition |
|---|---:|---|
| `INVALID_ID` | `400` | `userId` in the path is not a well-formed identifier |
| `MSG-4` | `404` | User `{userId}` does not exist or is soft‑deleted |
| `INVALID_QUERY_PARAM` | `400` | `filterable`, `image` or `docs` present but not the literal `true`/`false`; `limit` or `page` out of range or not an integer  |

`UNAUTHORIZED` and `MSG-5` no longer apply and must be removed from this endpoint's table. **No new exception codes** — `INVALID_ID`, `MSG-4` and `INVALID_QUERY_PARAM` all already exist.

## 5. Get a Tag by ID

**Purpose:** Publicly fetch a single tag of a given user. **No authentication, no feature check** — the owner is identified in the path, not by the session. Same access model as `GET /users/{userId}/tags`.
**Method/Path:** `GET /users/{userId}/tags/{id}`

**Semantics:** returns the tag **only if** it exists, belongs to `{userId}`, and the user is not soft‑deleted. Tags are **hard‑deleted**, so there is no `deleted_at` filter on the tag side. 

**`404` folds three conditions** — see notes: tag absent, tag owned by a different user, user absent. Deliberate, same convention as the experiences get‑by‑id.

### Path parameters

| Name | Required | Rules |
|---|---|---|
| `userId` | **yes** | Owner of the tag. Must be well-formed. Unknown  → `404 MSG-4`. |
| `id` | **yes** | Tag identifier. Must be well-formed. |

### Query parameters

None.

### Success

- **`200 OK`**

```json
{
  "id": "b41e...",
  "name": "javascript",
  "filterable": true,
  "docs_url": "https://docs.example.com/javascript",
  "image_url": "https://cdn.example.com/tags/b41e.svg",
}
```

The object shape is **identical to one `items[]` entry** of `GET /users/{userId}/tags` and to the Create/Update responses. Same serializer — do not let them drift.

### Response headers

| Header | Notes |
|---|---|
| `Cache-Control` | `private, no-store` — owner-scoped rows; only the portfolio summary is publicly cacheable. |

### Errors

Evaluated in this order; the first failure is returned.

| Code | HTTP | Condition |
|---|---:|---|
| `INVALID_ID` | `400` | `userId` or `id` in the path is not a well-formed identifier (the message names which) |
| `MSG-4` | `404` | User `{userId}` does not exist or is soft‑deleted |
| `MSG-14` | `404` | Tag `{id}` does not exist, or belongs to a different user |

`UNAUTHORIZED` and `MSG-5` do not apply and must not appear in this table. **No new exception codes** — `INVALID_ID`, `MSG-4` and `MSG-14` all already exist.


## 6. Reorder Tags

**Purpose:** Apply an explicit order to the caller's tags in one request. Requires the feature `PORTFOLIO_UPDATE`. This is the bulk path used by the profile's `◀ ▶` buttons.
**Method/Path:** `PUT /portfolio/tags/order`

**Content type:** `application/json` (unlike Create/Update, this request carries no file).

**Route registration:** this route must be registered **before** `PUT /portfolio/tags/{id}`; otherwise `order` is parsed as a tag id and the request fails with `400 INVALID_ID`.

### Request body

```json
{ "ids": ["b41e...", "c7d2..."] }
```

| Field | Type | Rules |
|---|---|---|
| `ids` | array of strings | **required**; non-empty, at most 200 entries, every entry a well-formed UUID, no duplicates. Missing → `MISSING_FIELD`; any other violation → `INVALID_FIELD` |

**Semantics:** the listed ids receive `1 … k` in the given order. Any owned tag not listed follows in its current relative order. The full sequence stays contiguous (no gaps, no duplicates).

### Success

- **`204 No Content`** — empty body.

### Errors

| Code | HTTP | Condition |
|---|---:|---|
| `UNAUTHORIZED` | `401` | Missing/invalid `accessToken` |
| `MSG-5` | `403` | Authenticated user does not have the `PORTFOLIO_UPDATE` feature |
| `MISSING_FIELD` | `400` | `ids` absent |
| `INVALID_FIELD` | `400` | `ids` empty, not an array, longer than 200, containing a non-UUID, or containing duplicates |
| `MSG-14` | `404` | An id is unknown or owned by another user; nothing is written |
