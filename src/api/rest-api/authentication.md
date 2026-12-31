---
outline: false
---

# Authentication (REST)

This is the REST quickref for credentials: the base URLs, the headers, and the exact calls that
produce a token. The full model — which credential each kind of client needs, and why — is on the
central [Authentication](/api/authentication) page.

## Base URLs and Headers

| Surface | Base | Headers |
|---------|------|---------|
| Shop | `/api/shop/*` | `X-STOREFRONT-KEY` on every request, plus `Authorization: Bearer <accessToken>` or `Bearer <cartToken>` where a customer or a cart is involved |
| Admin | `/api/admin/*` | `Authorization: Bearer <token>` only — no storefront key |

## Public Access

The storefront key alone reads public data — products, categories, CMS pages, channels, locales and
currencies:

```bash
curl -X GET "https://your-domain.com/api/shop/products" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx"
```

A missing key answers `401 missing_key`; an invalid, inactive or IP-restricted key answers
`403 invalid_key`; a key over its limit answers `429 rate_limit_exceeded` with `Retry-After`. The
key's quota is counted per key **and** per client address — 100 a minute by default — and a
signed-in customer is counted again on top of it, 120 a minute by default. Configure trusted proxies
so the real client address reaches the application.

Every answered storefront request carries `X-RateLimit-Limit`, `X-RateLimit-Remaining` and
`X-RateLimit-Reset`, where `Reset` is **seconds remaining** rather than a timestamp and a key with no
limit reports `-1`. The admin surface sends `X-RateLimit-Limit` and `X-RateLimit-Remaining` on answered requests, and a `429` there adds `Retry-After` and `X-RateLimit-Reset`, which is a Unix timestamp rather than a countdown.

## Signing a Customer In

```bash
curl -X POST "https://your-domain.com/api/shop/customer/login" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d '{"email":"john@example.com","password":"SecurePass@123","device_name":"iPhone 15","client_type":"mobile"}'
```

The `201` returns a **pair** of tokens. Send `accessToken` as `Authorization: Bearer <accessToken>`;
it lasts 15 minutes by default. Keep `refreshToken` in secure storage: it lasts 30 days by default
and works **once**.

```json
{
  "tokenType": "Bearer",
  "accessToken": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6Ii4uLiJ9...",
  "expiresIn": 900,
  "accessTokenExpiresAt": "2026-10-23T10:15:00+00:00",
  "refreshToken": "88|7c1f4e2a9b...",
  "refreshTokenExpiresAt": "2026-11-22T10:00:00+00:00",
  "session": { "id": 41, "name": "iPhone 15", "clientType": "mobile", "expiresAt": "2027-01-21T10:00:00+00:00" },
  "customer": { "id": 1529, "firstName": "John", "lastName": "Doe", "email": "john@example.com" },
  "cartId": null,
  "success": true,
  "message": "You have logged in successfully"
}
```

`token` is also present and repeats `accessToken`, for one release only, so that clients of the old
flow keep working — read `accessToken`. The legacy `apiToken` field is no longer returned.

A refused password login is an HTTP error, not a `201` with a flag: `401 invalid_credentials`,
`403 account_inactive`, `403 account_unverified`, or `429 too_many_login_attempts`. Malformed input
is `400`. Social login (`POST /api/shop/customer/social-login`) is the exception and still reports a
failure as `201` with `success: false`, so check that field on that one call.

Registration (`POST /api/shop/customers`) and social login return the same token fields, so a
customer is normally signed in the moment the account exists. **When email verification is on,
registration instead returns `token: null`** with a message asking the customer to verify the
address — handle that before assuming a session. Registration's answer also omits `tokenType` and
`session`, which login carries. Full field reference on the
[Customer Login](/api/rest-api/shop/customers/customer-login) page.

## Refreshing the Access Token

```bash
curl -X POST "https://your-domain.com/api/shop/customer/refresh" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d '{"refresh_token":"88|7c1f4e2a9b..."}'
```

This call needs the storefront key only — no bearer, so an expired access token is never in the way.
The answer is a new pair: store both. Refresh ahead of `accessTokenExpiresAt`, or when a request
answers `401 access_token_expired`, then retry that request once.

**Let only one refresh run at a time.** A refresh token works once, and presenting a used one
revokes the whole session, so two parallel refreshes with the same token sign the customer out.
On `401 refresh_token_invalid` or `401 unauthenticated`, log in again.

An access token is tied to the channel it was issued on, and the binding is checked on every
request. A token used on another channel answers `401 unauthenticated` — the same code as a revoked
session, and not something a refresh fixes. Treat `unauthenticated` as "log in again" and
`access_token_expired` as "refresh".

## Acting as a Guest

A guest builds a cart and places an order with a **cart token** as the bearer. Create the cart with
no `Authorization` header and read `cartToken` from the answer —
[Create Cart](/api/rest-api/shop/cart/create-cart) — then send it as
`Authorization: Bearer <cartToken>` alongside the storefront key on the cart and checkout calls.

```bash
curl -X POST "https://your-domain.com/api/shop/cart" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d '{}'
```

Called **with** a customer token instead, the same call returns that customer's active cart. To keep
a guest's cart across a sign-in, send its token as `guest_cart_token` on the login, or call
`POST /api/shop/cart/merge` with the customer token as the bearer afterwards. A bare `cartId` is not
enough — the merge needs the guest's token. See the [Cart](/api/workflows/shop/cart) and
[Checkout](/api/workflows/shop/checkout) workflows.

## Ending a Session

| What it does | Call |
|---|---|
| End this session | `POST /api/shop/customer/logout` |
| End every session of this customer | `POST /api/shop/customer/logout-all` |
| List my live sessions | `GET /api/shop/customer/sessions` |
| Revoke one of my sessions | `DELETE /api/shop/customer/sessions/{id}` |
| Check a token | `POST /api/shop/customer/verify-token` |

## Authenticating an Admin Client

Admin clients send `Authorization: Bearer <token>` to `/api/admin/*`, with one of two tokens: an
**access token** from `POST /api/admin/auth/login`, renewed at `POST /api/admin/auth/refresh`, for an
app a person signs in to; or an **API token** issued in *Settings → API Tokens* for a server
integration. The `<id>|<secret>` Integration tokens are removed. See
[Admin Authentication](/api/rest-api/admin/authentication) for the login flow, two-factor,
sessions, API token domain binding, permissions and rate limits.

## Related Documentation

- [Authentication](/api/authentication) — the full model across both surfaces
- [Status Codes](/api/errors) — how failures are reported, including every `401` code
- [Rate Limiting](/api/rate-limiting) — the per-key, per-customer and per-admin limits
- [Pagination](/api/pagination) · [Sorting](/api/sorting)
