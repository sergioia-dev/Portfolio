
## 1. Get Public Account & Profile Information

**Purpose:** Retrieve a user's public profile by identifier. This endpoint is **public** — no authentication is required; the profile owner is identified by the path parameter, never by the session.

**Method/Path:** `GET /users/{id}`

**Semantics:** resolves the user directly from the `{id}` path parameter. The account `email` is exposed **only** when `information.business_email` is `NULL` (privacy fallback); when a `business_email` is set, the top-level `email` field is `null`. The `password` hash is never included. Soft-deleted accounts (`is_deleted = TRUE` or `deleted_at IS NOT NULL`) are treated as non-existent (`404 MSG-4`). `information` is `null` when the user has not initialized a profile.

### Path parameters

| Name | Required | Rules |
|---|---|---|
| `id` | yes | Well-formed user identifier (`INVALID_USER_ID` on malformed format) |

### Success

- **`200 OK`**

```json
{
  "id": "01936f8a-7b1c-7d3e-8f2a-1b4c5d6e7f80",
  "username": "sergio-dev",
  "email": "sergio@example.com",
  "provider": "LOCAL",
  "role": "ANY",
  "information": {
    "image_url": "https://storage.googleapis.com/{bucket}/users/{id}/{uuid}.png",
    "full_name": "Sergio Idarraga Aguirre",
    "phone": "+573001234567",
    "country": "Colombia",
    "github_url": "https://github.com/username",
    "gitlab_url": "https://gitlab.com/username",
    "linkedin_url": "https://www.linkedin.com/in/username",
    "daily_dev_url": "https://app.daily.dev/username",
    "business_email": "contact@example.com"
  }
}
```

> **Privacy note:** `email` is `null` whenever `information.business_email` is set — the account email is exposed only as a fallback when no business email is configured.

### Errors

Evaluated in this order; the first failure is returned.

| Code | HTTP | Condition |
|---|---:|---|
| `INVALID_USER_ID` | `400` | `{id}` in the path is not a well-formed identifier |
| `MSG-4` | `404` | User `{id}` does not exist or is soft-deleted |

---


## 2. Get Own Account & Profile Information

**Purpose:** Retrieve the authenticated owner's own profile without knowing its identifier. **Authentication is required** — the owner is identified by the session, never by a path parameter. The response is identical to `GET /users/{id}` for the same account, including the `email` privacy fallback and the `information: null` rule.

**Method/Path:** `GET /users/me`

**Semantics:** resolves the user from the access token. Soft-deleted accounts are treated as non-existent (`404 MSG-4`, and their tokens are rejected with `401 UNAUTHORIZED`).

### Success

- **`200 OK`**

```json
{
  "id": "01936f8a-7b1c-7d3e-8f2a-1b4c5d6e7f80",
  "username": "sergio-dev",
  "email": null,
  "provider": "LOCAL",
  "role": "ANY",
  "information": {
    "image_url": "https://storage.googleapis.com/{bucket}/users/{id}/{uuid}.png",
    "full_name": "Sergio Idarraga Aguirre",
    "phone": "+573001234567",
    "country": "Colombia",
    "github_url": "https://github.com/username",
    "gitlab_url": "https://gitlab.com/username",
    "linkedin_url": "https://www.linkedin.com/in/username",
    "daily_dev_url": "https://app.daily.dev/username",
    "business_email": "contact@example.com"
  }
}
```

### Errors

| Code | HTTP | Condition |
|---|---|---:|
| `UNAUTHORIZED` | `401` | Missing, malformed, or expired access token |
| `MSG-4` | `404` | The authenticated account no longer exists or is soft-deleted |

---

## 3. Update Own Account & Profile Information

**Purpose:** Update the authenticated owner's account attributes (`users`) and/or profile details (`user_information`). Only the user who owns the account can perform this action.

**Method/Path:** `PATCH /users/me`

**Semantics:** partial update (`PATCH`) applied atomically within a single database transaction across `users` and `user_information` (sharing the same UUID `id` via a 1:1 relationship, upserting `user_information` if not yet initialized). The request is `multipart/form-data`: text fields carry the account/profile values, the optional `image` part uploads a profile picture, and `remove_image` clears it. Omitted fields retain their current values. A newly uploaded image replaces the previous one (the old stored object is deleted best-effort) and its public URL is written to `image_url`. `remove_image=true` removes the current image and sets `image_url` to `NULL`; it is mutually exclusive with `image`. `username`/`email` uniqueness is enforced by DB unique constraints. Updating `password` hashes the new value with Argon2/bcrypt; if the account uses an external OAuth provider (`provider != LOCAL`), password updates are rejected.

> **Clearing fields:** sending an empty string (`""`) for any nullable profile field — `full_name`, `phone`, `country`, `github_url`, `gitlab_url`, `linkedin_url`, `daily_dev_url`, or `business_email` — clears it (sets it to `NULL`).

### Request body (`multipart/form-data`)

| Field | Type | Rules |
|---|---|---|
| `username` | text | optional; max 39 chars of letters, numbers, and single hyphens (`INVALID_USERNAME`); unique (`MSG-1`) |
| `email` | text | optional; valid email, max 320 chars (`INVALID_EMAIL`); unique (`MSG-2`) |
| `password` | text | optional; min 8 chars with 1 uppercase, 1 lowercase, 1 number, 1 special char `@ ! & - _` (`MSG-3`) |
| `full_name` | text | optional; 1..255 chars, no control characters (`INVALID_NAME` / `INVALID_FIELD`) |
| `phone` | text | optional; valid phone format, max 17 chars (`INVALID_FORMAT`) |
| `country` | text | optional; non-blank, max 50 chars (`INVALID_FIELD`) |
| `github_url` | text | optional; valid absolute URL, max 2048 chars (`INVALID_URL`) |
| `gitlab_url` | text | optional; valid absolute URL, max 2048 chars (`INVALID_URL`) |
| `linkedin_url` | text | optional; valid absolute URL, max 2048 chars (`INVALID_URL`) |
| `daily_dev_url` | text | optional; valid absolute URL, max 2048 chars (`INVALID_URL`) |
| `business_email` | text | optional; valid email, max 320 chars (`INVALID_EMAIL`) |
| `image` | file | optional; JPEG, PNG or WebP, max 5 MB (`INVALID_IMAGE`) |
| `remove_image` | text | optional; `"true"` or `"false"` (`INVALID_FIELD`); mutually exclusive with `image` |

**Body format**

```http
PATCH /users/me
Content-Type: multipart/form-data; boundary=----x

------x
Content-Disposition: form-data; name="username"

sergio-dev
------x
Content-Disposition: form-data; name="full_name"

Sergio Idarraga Aguirre
------x
Content-Disposition: form-data; name="image"; filename="avatar.png"
Content-Type: image/png

<binary image data>
------x--
```

### Success

- **`200 OK`** — returns the updated account and profile object with the same structure as `GET /users/{id}`.

### Errors

Evaluated in this order; the first failure is returned.

| Code | HTTP | Condition |
|---|---:|---|
| `UNSUPPORTED_MEDIA_TYPE` | `415` | `Content-Type` header is not `multipart/form-data` |
| `UNAUTHORIZED` | `401` | Missing/invalid `accessToken`, or token does not resolve to an active, non-deleted account owner |
| `INVALID_FIELD` | `400` | A field has an invalid type or exceeds column max length (`country` > 50, `full_name` > 255, malformed `remove_image`) |
| `INVALID_USERNAME` | `400` | `username` is empty or does not match at most 39 chars of letters, numbers, and single hyphens |
| `INVALID_EMAIL` | `400` | `email` or `business_email` is not a valid email address |
| `MSG-3` | `400` | `password` does not meet the required complexity |
| `INVALID_NAME` | `400` | `full_name` contains control characters or is blank when provided |
| `INVALID_FORMAT` | `400` | `phone` is not a valid phone format or exceeds 17 characters |
| `INVALID_URL` | `400` | `github_url`, `gitlab_url`, `linkedin_url`, or `daily_dev_url` is not a valid absolute URL or exceeds 2048 chars |
| `INVALID_IMAGE` | `400` | `image` is not a valid JPEG/PNG/WebP or exceeds 5 MB |
| `MSG-1` | `409` | `username` is already taken by another account |
| `MSG-2` | `409` | `email` is already registered to another account |

---

## 4. Soft Delete Own Account

**Purpose:** Soft delete the authenticated owner's account. Only the user who owns the account can delete it.

**Method/Path:** `DELETE /users/me`

**Semantics:** **soft delete.** Sets `is_deleted = TRUE` and `deleted_at = CURRENT_TIMESTAMP` on the `users` row matching the authenticated owner, and immediately clears/revokes the `accessToken` and `refreshToken` cookies (`Max-Age=0`). Once soft-deleted:

- All authenticated endpoints reject the user's tokens with `401 UNAUTHORIZED`.
- Public endpoints (`GET /users/{userId}/...`, `GET /users/{id}`) treat the user as non-existent and return `404 MSG-4`.
- Associated portfolio resources (`experiences`, `projects`, `contributions`) are excluded from public read paths while the user is soft-deleted.
- A retention job permanently purges rows past the retention window.

No request body is expected — any body sent is ignored.

### Success

- **`204 No Content`** — empty body, with `Set-Cookie` headers clearing `accessToken` and `refreshToken`.

### Errors

Evaluated in this order; the first failure is returned.

| Code | HTTP | Condition |
|---|---:|---|
| `UNAUTHORIZED` | `401` | Missing/invalid `accessToken`, token does not resolve to an active user, or account is already soft-deleted (`is_deleted = TRUE`) |

There are no body-validation errors: this endpoint accepts no body.
