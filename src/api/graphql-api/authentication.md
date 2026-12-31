---
outline: false
---

# Authentication (GraphQL)

This is the GraphQL quickref for credentials: the two endpoints, the headers, and the exact
operations that produce a token. The full model — which credential each kind of client needs, and
why — is on the central [Authentication](/api/authentication) page.

## Endpoints and Headers

| Surface | Endpoint | Headers |
|---------|----------|---------|
| Shop | `POST /api/graphql` | `X-STOREFRONT-KEY` on every operation, plus `Authorization: Bearer <accessToken>` or `Bearer <cartToken>` where a customer or a cart is involved |
| Admin | `POST /api/admin/graphql` | `Authorization: Bearer <token>` only — no storefront key |

The two endpoints are separate schemas with separate token audiences, so an admin token is refused
on `/api/graphql` and a customer token on `/api/admin/graphql`. A `GET` request carrying a `query`
needs the storefront key just as a `POST` does; only opening the playground does not.

## Public Access

The storefront key alone reads public data — products, categories, CMS pages, channels, locales and
currencies:

```bash
curl -X POST "https://your-domain.com/api/graphql" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d '{"query":"query { products(first: 10) { edges { node { id name } } } }"}'
```

Schema introspection is the one operation the key is not required for.

Two details that catch people out. A storefront key that is unknown, inactive or used from an
address it does not allow is refused with **`401 invalid_key` on GraphQL**, where the same key on a
REST path answers `403` — the asymmetry is real. And an authentication failure here is settled
before the GraphQL layer runs, so it arrives with a `4xx` status and an `error` field rather than as
a `200` with `errors[]`; the same body also carries `errors[0].extensions.code`, alongside
`extensions.status` and, when a limit was hit, `extensions.retryAfter`.

## Signing a Customer In

```graphql
mutation CreateCustomerSession {
  createCustomerSession(
    input: {
      email: "john@example.com"
      password: "SecurePass@123"
      deviceName: "iPhone 15"
      clientType: "mobile"
    }
  ) {
    customerSession {
      tokenType
      accessToken
      expiresIn
      accessTokenExpiresAt
      refreshToken
      refreshTokenExpiresAt
      session
      customer
      cartId
      success
      message
    }
  }
}
```

The payload key is `customerSession`. `session` and `customer` are `Iterable`, so select them as
plain fields with no subselection.

Send `accessToken` as `Authorization: Bearer <accessToken>`; it lasts 15 minutes by default. Keep
`refreshToken` in secure storage: it lasts 30 days by default and works **once**. The payload also
carries `token`, which repeats `accessToken` for one release so that clients of the old flow keep
working — read `accessToken`.

`createSocialCustomerSession` returns the same payload for a social sign-in, and registration returns
the token fields too, so a customer is normally signed in the moment the account exists. **When
email verification is on, registration instead returns `token: null`** with a message asking the
customer to verify the address — handle that before assuming a session. Full field reference on the
[Customer Login](/api/graphql-api/shop/mutations/customer-login) page.

An access token is tied to the channel it was issued on, and the binding is checked on every request.
A token used on another channel is refused with `unauthenticated` — the same code as a revoked
session, and not something a refresh fixes. Treat `unauthenticated` as "log in again" and
`access_token_expired` as "refresh".

## Refreshing the Access Token

```graphql
mutation RefreshCustomerSession {
  refreshCustomerSession(input: { refreshToken: "88|7c1f4e2a9b..." }) {
    customerSession {
      tokenType
      accessToken
      expiresIn
      accessTokenExpiresAt
      refreshToken
      refreshTokenExpiresAt
      session
      customer
    }
  }
}
```

This operation needs the storefront key only — no bearer, so an expired access token is never in the
way. The answer is a new pair: store both. Refresh ahead of `accessTokenExpiresAt`, or when an
operation is refused with `access_token_expired`, then retry it once.

**Let only one refresh run at a time.** A refresh token works once, and presenting a used one
revokes the whole session, so two parallel refreshes with the same token sign the customer out. On
`refresh_token_invalid` or `unauthenticated`, log in again.

## Acting as a Guest

A guest builds a cart and places an order with a **cart token** as the bearer:

```graphql
mutation CreateCart {
  createCart(input: {}) {
    cart {
      _id
      cartToken
      isGuest
    }
  }
}
```

Send the returned `cartToken` as `Authorization: Bearer <cartToken>` alongside the storefront key on
the cart and checkout operations. Called **with** a customer token instead, `createCart` returns
that customer's active cart.

To keep a guest's cart across a sign-in, pass its token as `guestCartToken` on
`createCustomerSession`, or call `mergeCart` with the customer token as the bearer afterwards. A
bare `cartId` is not enough — the merge needs the guest's token. See the
[Cart](/api/workflows/shop/cart) and [Checkout](/api/workflows/shop/checkout) workflows.

## Ending a Session

| What it does | Operation | Payload key |
|---|---|---|
| End this session | `deleteCurrentCustomerSession(input: {})` | `customerSession { success message }` |
| End every session of this customer | `deleteAllCustomerSession(input: {})` | `customerSession { revoked success message }` |
| List my live sessions | `customerSessions` | — (a query returning a plain list) |
| Revoke one of my sessions | `deleteCustomerSession(input: { id: ... })` | `customerSession` — the full `CustomerSession` |
| Check a token | `verifyCustomerSession(input: {})` | `customerSession { isValid sessionId sessionExpiresAt }` |

## Authenticating an Admin Client

Admin clients send `Authorization: Bearer <token>` to `/api/admin/graphql`, with one of two tokens:
an **access token** from `createAdminApiSession`, renewed with `refreshAdminApiSession`, for an app a
person signs in to; or an **API token** issued in *Settings → API Tokens* for a server integration.
The `<id>|<secret>` Integration tokens are removed. See
[Admin Authentication](/api/graphql-api/admin/authentication) for the login flow, two-factor,
sessions, API token domain binding, permissions and rate limits.

## Related Documentation

- [Authentication](/api/authentication) — the full model across both surfaces
- [Status Codes](/api/errors) — how failures are reported, including every `401` code
- [Identifiers](/api/graphql-api/identifiers) — `id` versus `_id`, and why every stored `id` changed
- [Rate Limiting](/api/rate-limiting) — the per-key, per-customer and per-admin limits
