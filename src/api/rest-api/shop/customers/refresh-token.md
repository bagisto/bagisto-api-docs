---
outline: false
examples:
  - id: refresh-token
    title: Refresh the Access Token
    description: Exchange the refresh token for a new access token and a new refresh token in the same session. Takes the storefront key only — no Authorization header.
    request: |
      curl -X POST "http://localhost/api/shop/customer/refresh" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -d '{
          "refresh_token": "88|7c1f4e2a9b..."
        }'
    response: |
      HTTP/1.1 200 OK

      {
        "tokenType": "Bearer",
        "accessToken": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6Ii4uLiJ9.eyJ0eXAiOiJjdXN0b21lcl9hY2Nlc3MiLCJzdWIiOjE1Mjl9.c2lnbmF0dXJl",
        "expiresIn": 900,
        "accessTokenExpiresAt": "2026-10-23T10:15:00+00:00",
        "refreshToken": "89|3a7b2c9d1e...",
        "refreshTokenExpiresAt": "2026-11-22T10:00:00+00:00",
        "session": {
          "id": 41,
          "name": "iPhone 15",
          "clientType": "mobile",
          "expiresAt": "2027-01-21T10:00:00+00:00"
        },
        "customer": {
          "id": 1529,
          "firstName": "John",
          "lastName": "Doe",
          "email": "john@example.com"
        }
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: refresh_token_invalid — the refresh token is unknown, expired, already used (which also revokes its session) or revoked, the session ended, or the customer is inactive
        solution: Log in again with POST /api/shop/customer/login and store the new pair.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.
      - error: 422 Unprocessable Content
        cause: No refresh_token in the body
        solution: Post the refresh token under the snake_case key refresh_token.
      - error: 429 Too Many Requests
        cause: too_many_refresh_requests — more token refreshes in this session than allowed in a minute, 10 by default
        solution: Wait for the Retry-After seconds, then retry the same refresh token.

---

# Refresh the Access Token

Returns a new access token and a new refresh token in the same session; the refresh token sent stops working. Presenting a refresh token that was already used revokes the whole session. Once the refresh token expires, or the session reaches its absolute lifetime, log in again. Needs the storefront key only.

A storefront access token lasts **15 minutes** by default, so this is the call that keeps a signed-in shopper signed in. Without it, every customer-scoped call starts failing a quarter of an hour after login and the only recovery is asking for the password again.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/customer/refresh` | POST |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Accept` | No | `application/json` |

There is **no `Authorization` header on this call**. The refresh token in the body is the credential, which is what lets a client recover after its access token has already expired.

## Request Body

```json
{
  "refresh_token": "88|7c1f4e2a9b..."
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `refresh_token` | string | Yes | The `refreshToken` from the last login, registration or refresh. Maximum 4096 characters. |

The key is snake_case, as it is on login. The camelCase form `refreshToken` is accepted as well: the processor snake_cases every key of the body before validating it. The spec documents only the snake_case key, so prefer it. The token must travel **in the body** — the same code reads the request payload only, so `?refresh_token=` on the query string is not seen and answers `422`.

## Response Fields

`200 OK`, with the same flat token-pair shape login returns, minus login's compatibility fields.

| Field | Type | Description |
|-------|------|-------------|
| `tokenType` | string | Always `Bearer`. |
| `accessToken` | string | The new JWT. Send it as `Authorization: Bearer <accessToken>` on every customer-scoped request. |
| `expiresIn` | integer | Lifetime of the new access token in seconds — `900` (15 minutes) by default. |
| `accessTokenExpiresAt` | string | When the new access token expires, ISO-8601. |
| `refreshToken` | string | **A new refresh token.** Replace the stored one with it; the value you sent no longer works. |
| `refreshTokenExpiresAt` | string | When the new refresh token expires, ISO-8601 — 30 days out by default. |
| `session` | object | The session the pair belongs to: `id`, `name`, `clientType`, `expiresAt`. Refreshing does not start a new session. |
| `customer` | object | The signed-in customer: `id`, `firstName`, `lastName`, `email`. |

Null fields are not stripped from this response, so every key above is present on every answer.

## Token Lifetimes

| Setting | Default | What it governs |
|---------|---------|-----------------|
| Access token | 15 minutes | How long `accessToken` authenticates a request. |
| Refresh token | 30 days | How long this endpoint will still exchange the pair. |
| Session lifetime | 90 days | The absolute ceiling, however often the session is refreshed. |
| Refreshes per minute | 10 | Per session; beyond it the call answers `429`. |

The defaults come from the package configuration and can be overridden in the admin panel, so read `expiresIn` from the response rather than hardcoding 900.

## Rotation

Each refresh **rotates both tokens**: the pair you send is retired and a new pair comes back. Two consequences shape client code.

1. **Store the new pair atomically.** A client that keeps the old refresh token after a successful exchange will present a used token later and lose the session.
2. **Never retry a refresh with the same value after a success.** A reused refresh token is treated as a stolen one: the response is `401 refresh_token_invalid` and the whole session is revoked, signing that device out. A `429` is the one safe retry — nothing was exchanged, so the same token is still valid once `Retry-After` has passed.

Serialize refreshes per session. If several requests fail with `401 access_token_expired` at once, let the first one refresh and have the rest wait for its result; parallel refreshes race and one of them will present a used token.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `400` | — | Invalid input. |
| `401` | `refresh_token_invalid` | Unknown, expired, already used, or revoked refresh token; the session ended; or the customer is inactive. The session is gone — log in again. |
| `403` | `invalid_key` | The storefront key is invalid or inactive, or not allowed from this IP address. |
| `422` | — | No `refresh_token` in the body. |
| `429` | `too_many_refresh_requests` | More refreshes in this session than the per-minute allowance. A `Retry-After` header carries the seconds to wait. |

```json
{
  "message": "The refresh token is invalid or has expired. Please log in again.",
  "error": "refresh_token_invalid"
}
```

Distinguish the two `401`s a client sees. `access_token_expired` on an ordinary call means *refresh now*; `refresh_token_invalid` from this call means *the session is over, log in again*. Treating the second as retryable produces a refresh loop.

## Staying Signed In

A storefront client holds a short access token and a long refresh token, and keeps itself signed in like this:

1. Store `accessToken`, `accessTokenExpiresAt`, `refreshToken` and `refreshTokenExpiresAt` from login.
2. Send the access token on every customer-scoped call.
3. When a call answers `401 access_token_expired` — or shortly before `accessTokenExpiresAt`, which avoids the failed call — post the refresh token here.
4. Replace both stored tokens with the new pair and retry the original request once.
5. On `401 refresh_token_invalid`, clear the stored pair and send the shopper to the login screen.

Refreshing ahead of expiry is the smoother of the two triggers, but it is not free: the per-minute allowance is per session, so a client that refreshes on a timer should use one timer, not one per in-flight request.

## Related Resources

- [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) — obtain the first token pair
- [Register a New Customer](/api/rest-api/shop/customers/customer-registration) — create an account and receive a pair
- [Verify Customer Bearer Token](/api/rest-api/shop/customers/customer-verify-token) — check whether a stored access token still resolves
- [List the Signed-in Customer's Active Sessions](/api/rest-api/shop/customers/list-customer-sessions) — the sessions a refresh keeps alive
- [Log Out of the Current Session](/api/rest-api/shop/customers/customer-logout) — end this session and its refresh token
- [Authentication](/api/authentication) — the full storefront and admin token model
