---
outline: false
apiType: rest
examples:
  - id: admin-refresh-token
    title: Refresh the Access Token
    description: Exchange the refresh token for a new access token and a new refresh token in the same session. The refresh token in the body is the credential — there is no Authorization header.
    request: |
      curl -X POST "https://your-domain.com/api/admin/auth/refresh" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -d '{
          "refresh_token": "77|3f9c0d..."
        }'
    response: |
      HTTP/1.1 200 OK

      {
        "tokenType": "Bearer",
        "accessToken": "eyJhbGciOiJFUzI1NiIsImtpZCI6Ii4uLiIsInR5cCI6IkpXVCJ9.eyJ...",
        "expiresIn": 900,
        "accessTokenExpiresAt": "2026-10-21T10:15:00+05:30",
        "refreshToken": "77|3f9c0d...",
        "refreshTokenExpiresAt": "2026-11-20T10:00:00+05:30",
        "session": {
          "id": 12,
          "name": "iPhone",
          "clientType": "mobile",
          "expiresAt": "2027-01-19T10:00:00+05:30"
        },
        "admin": {
          "id": 3,
          "name": "Example Admin",
          "email": "admin@example.com",
          "role": {
            "id": 1,
            "name": "Administrator",
            "permissionType": "all"
          }
        },
        "permissions": ["*"]
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: refresh_token_invalid — the token is unknown, expired, already used (which also revokes its session) or revoked, the session ended or reached its absolute lifetime, or the admin is inactive
        solution: Clear the stored pair and log in again with POST /api/admin/auth/login. Do not retry the refresh.
      - error: 422 Unprocessable Content
        cause: No refresh_token in the body
        solution: Post the refresh token under the snake_case key refresh_token.
      - error: 429 Too Many Requests
        cause: rate_limit_exceeded — more requests from this client address in a minute than the allowance for callers without a token, 60 by default
        solution: Wait for the Retry-After seconds, then retry the same refresh token. Nothing was exchanged, so it is still valid.
---

# Refresh the Access Token

Returns a new access token and a new refresh token in the same session; the refresh token sent stops working. Presenting a refresh token that was already used revokes the whole session. Once the refresh token expires, or the session reaches its absolute lifetime, log in again.

An admin access token lasts **15 minutes** by default, so this is the call that keeps a signed-in admin signed in. Without it, every Admin API request starts answering `401 access_token_expired` a quarter of an hour after login, and the only recovery is asking for the password — and the second factor — again.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/auth/refresh` | POST |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `Accept` | No | `application/json` |

There is **no `Authorization` header on this call**. The refresh token in the body is the credential, which is what lets a client recover after its access token has already expired. The operation declares no security scheme and checks no ACL key; the session the token names decides who is being refreshed.

## Request Body

```json
{
  "refresh_token": "77|3f9c0d..."
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `refresh_token` | string | Yes | The `refreshToken` from the last login, two-factor verification or refresh, in `<id>\|<secret>` form. The spec declares no length; the code accepts up to 4096 characters. |

The token must travel **in the body**. The processor reads the request payload only, so `?refresh_token=` on the query string is not seen and answers `422`.

## Response Fields

`200 OK`, with the same flat token-pair shape login returns, minus login's two-factor fields.

| Field | Type | Description |
|-------|------|-------------|
| `tokenType` | string | Always `Bearer`. |
| `accessToken` | string | The new JWT. Send it as `Authorization: Bearer <accessToken>` on every Admin API request. |
| `expiresIn` | integer | Lifetime of the new access token in seconds — `900` (15 minutes) by default. |
| `accessTokenExpiresAt` | string | When the new access token expires, ISO-8601. |
| `refreshToken` | string | **A new refresh token.** Replace the stored one with it; the value you sent no longer works. |
| `refreshTokenExpiresAt` | string | When the new refresh token expires, ISO-8601 — 30 days out by default, never past the session's own expiry. |
| `session` | object | The session the pair belongs to: `id`, `name`, `clientType`, `expiresAt`. Refreshing does not start a new session. |
| `admin` | object | The signed-in admin: `id`, `name`, `email` and a nested `role`. |
| `permissions` | array | The ACL keys the role grants, or `["*"]`. Re-read them here — a role change between refreshes shows up in this field. |

Null fields are not stripped from this response, so every key above is present on every answer.

## Token Lifetimes

| Setting | Default | Range | What it governs |
|---------|---------|-------|-----------------|
| Access Token Lifetime (minutes) | 15 | 5–60 | How long `accessToken` authenticates a request. |
| Refresh Token Lifetime (days) | 30 | 1–90 | How long this endpoint will still exchange the pair. |
| Absolute Session Lifetime (days) | 90 | 1–365 | The ceiling, however often the session is refreshed. |

The defaults come from the package configuration and are overridden under **Configuration → API → Admin Authentication → Token Lifetimes**, so read `expiresIn` from the response rather than hardcoding 900. A changed lifetime applies to tokens issued afterwards.

Both expiries are clamped to the session: an access token issued near the end of the absolute lifetime expires with the session, and so does a refresh token whose 30 days would run past it. A client that watches only `refreshTokenExpiresAt` therefore has the date it needs — there is no separate session-end surprise to handle, as long as it reads the field instead of adding thirty days itself.

Unlike the storefront, admin refreshing has **no per-session limit of its own**. The only ceiling is the per-minute allowance for callers without a token, 60 by default, counted per client address — which is why a `429` here always carries `rate_limit_exceeded`.

## Rotation and Reuse

Each refresh **rotates both tokens**: the pair you send is retired and a new pair comes back. Two consequences shape client code.

1. **Store the new pair atomically.** A client that keeps the old refresh token after a successful exchange will present a used token later and lose the session.
2. **Never retry a refresh with the same value after a success.** A reused refresh token is read as a stolen one. The response is `401 refresh_token_invalid`, the whole session is revoked — signing that device out of the Admin API at once — and the reuse is written to the audit as its own event, so it is visible under *Settings → API Audit* rather than lost among ordinary failures.

That reaction is deliberate: the package cannot tell a thief's copy from the owner's, so it ends the session either way and makes the admin log in again. The cost of a client bug here is a forced login, which is why the retry rule is worth encoding once rather than per call site.

Serialize refreshes per session. If several requests fail with `401 access_token_expired` at once, let the first one refresh and have the rest wait for its result; two refreshes sent in parallel with the same token count as reuse, and the loser revokes the session for both.

A `429` is the one safe retry. Nothing was exchanged — the request never reached the exchange — so the same refresh token is still valid once `Retry-After` has passed.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `400` | — | Invalid input. |
| `401` | `refresh_token_invalid` | The token is unknown, expired, already used (which also revokes its session) or revoked; the session ended or reached its absolute lifetime; or the admin is inactive. The session is gone — log in again. |
| `422` | — | No `refresh_token` in the body. |
| `429` | `rate_limit_exceeded` | The client address is over its per-minute allowance. `Retry-After` carries the seconds to wait. |

```json
{
  "type": "/errors/401",
  "title": "Unauthorized",
  "status": 401,
  "detail": "The refresh token is invalid or has expired. Please log in again.",
  "message": "The refresh token is invalid or has expired. Please log in again.",
  "error": "refresh_token_invalid"
}
```

One code covers every cause, by design — an unknown token and a revoked session answer alike, so a caller learns nothing about which it holds. There is no `403` on this operation: a deactivated admin's refresh is refused as `401 refresh_token_invalid` like any other dead session, not as `account_inactive`.

Distinguish the two `401`s a client sees. `access_token_expired` on an ordinary call means *refresh now*; `refresh_token_invalid` from this call means *the session is over, log in again*. Treating the second as retryable produces a refresh loop.

## Staying Signed In

An admin client holds a short access token and a long refresh token, and keeps itself signed in like this:

1. Store `accessToken`, `accessTokenExpiresAt`, `refreshToken` and `refreshTokenExpiresAt` from login or two-factor verification.
2. Send the access token on every Admin API call.
3. When a call answers `401 access_token_expired` — or shortly before `accessTokenExpiresAt`, which avoids the failed call — post the refresh token here.
4. Replace both stored tokens with the new pair and retry the original request once.
5. On `401 refresh_token_invalid`, clear the stored pair and send the admin to the login screen.

Refreshing ahead of expiry is the smoother of the two triggers. Use one timer per session rather than one per in-flight request: the point is not the rate limit, which is generous here, but that concurrent refreshes are what produce a reuse.

## Related Resources

- [Log In with Email and Password](/api/rest-api/admin/auth/login) — obtain the first token pair
- [Finish a Login with a Two-Factor Code](/api/rest-api/admin/auth/two-factor) — the other way a pair is issued
- [List My Active Sessions](/api/rest-api/admin/auth/list-sessions) — the sessions a refresh keeps alive, with `lastUsedAt`
- [Log Out of the Current Session](/api/rest-api/admin/auth/logout) — end this session and its refresh token
- [Admin Authentication](/api/rest-api/admin/auth/) — the tag overview, with every default in one table
- [Refresh the Access Token (storefront)](/api/rest-api/shop/customers/refresh-token) — the customer-side twin of this call
