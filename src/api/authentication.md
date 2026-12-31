# API Authentication Guide

Which credential each API surface needs, how to get one, and how to keep it fresh. Read this before any endpoint page: every call in the reference assumes you already hold the right credential, and the two surfaces do not share one.

There are two surfaces, each with a fixed scheme:

- **Shop API** (`/api/shop/*`, `POST /api/graphql`) — always send the `X-STOREFRONT-KEY`. That alone covers browsing plus the handful of writes any visitor may make. For anything tied to a customer account, add that customer's **access token** as the Bearer. A guest can shop and check out without an account by using a **guest cart token** as the Bearer instead.
- **Admin API** (`/api/admin/*`, `POST /api/admin/graphql`) — send an admin Bearer token, and no storefront key. It is either an **access token** from signing in, or an **API token** issued to a server integration.

::: warning Changed in v3.0.0-beta1
Integration tokens are gone, and so are their screens. Customers no longer authenticate with Laravel Sanctum tokens. Both surfaces now issue short-lived JWT **access tokens** with a **refresh token** beside them, so the old advice — "there is no refresh flow, just get a new credential" — no longer applies. If you are migrating a 2.4 client, read [Credential Lifetimes](#credential-lifetimes) first.
:::

## Quick Authentication Overview

| Your use case | What to send | Surface | Read more |
|---|---|---|---|
| **Public data and open forms** (products, categories, contact, newsletter, registration) | `X-STOREFRONT-KEY` | Shop API | [Public APIs](#_1-public-apis-storefront) |
| **Guest cart and checkout** | `X-STOREFRONT-KEY` + `Authorization: Bearer <cartToken>` | Shop API | [Guest Checkout](#guest-checkout-order-without-an-account) |
| **Customer operations** (profile, addresses, order history) | `X-STOREFRONT-KEY` + `Authorization: Bearer <accessToken>` | Shop API | [Customer APIs](#_2-customer-apis) |
| **An admin app someone signs in to** | `Authorization: Bearer <accessToken>` | Admin API | [Admin APIs](#_3-admin-apis) |
| **A server integration** (ERP, PIM, warehouse) | `Authorization: Bearer <API token>` | Admin API | [API Tokens](#api-tokens-for-server-integrations) |

## Authentication Architecture

These are separate systems, not one scheme with several modes:

- **Storefront key** — a store-wide key checked at the edge of every storefront request. It identifies the client *application*, never a person, and it is public by design.
- **Customer access token** — an ES256-signed JWT issued by customer login, registration or social login. Short-lived, paired with a refresh token, and tied to the channel it was issued on.
- **Guest cart token** — stands in for a customer token for the life of one guest cart.
- **Admin access token** — an ES256-signed JWT issued by admin login. Short-lived, paired with a refresh token, scoped to a session.
- **Admin API token** — an ES256-signed JWT created in the admin panel or the console for a server integration, bound to a domain, with no refresh.

Because they are independent, one never substitutes for another: an admin token sent to a shop route still fails on the missing storefront key, and a storefront key sent to an admin route is ignored.

Common ground: every secret is generated cryptographically, the two JWT families are signed with the same key pair under different audiences, lifetimes are configurable in the admin panel, and rate limits apply per credential. In production the API also sends an HSTS header — that instructs browsers, it does not by itself reject a plaintext request, so terminate TLS in front of the application.

## 1. Public APIs (Storefront)

**Best for:** anything a visitor can do before they have an account — browsing the catalog, and the small set of open forms.

### The Basics

- **What you need:** the `X-STOREFRONT-KEY` header
- **What you get:** all public storefront data, plus the writes listed below
- **Who can use it:** anyone, with no login
- **Good for:** mobile apps, websites, third-party integrations

### What You Can Do

Reads available with the key alone:

- Browse products and read full product detail
- View categories and the category tree
- Read product attributes and variants
- Read CMS pages and content
- Read the available countries, states, locales and currencies
- Read the shipping and payment methods a store offers

### The Key Is Not Read-Only

This is the part that surprises people. Several endpoints accept a write on the storefront key alone, with no Bearer token, because they are open to any visitor by design:

| Write | Endpoint |
|---|---|
| Submit a contact-form enquiry | [`POST /api/shop/contact-us`](/api/rest-api/shop/contact-us/submit-contact-us) |
| Subscribe to the newsletter | [`POST /api/shop/newsletters`](/api/rest-api/shop/newsletter/subscribe) |
| Register a customer account | [`POST /api/shop/customers`](/api/rest-api/shop/customers/customer-registration) |
| Create a cart | [`POST /api/shop/cart`](/api/rest-api/shop/cart/create-cart) |

Treat the storefront key as a **public** credential — it ships inside browser bundles and mobile apps, so anyone can read it and replay these calls. Put your own abuse controls in front of the open forms; the key identifies your app, it does not vouch for the person using it.

### Using the Storefront Key

**1. Get a key**

```bash
php artisan bagisto-api:generate-key --name="Web Storefront"
```

You get something like `pk_storefront_xxxxxxxxxxxxx`, printed once. The installer also writes one to `.env` as `STOREFRONT_PLAYGROUND_KEY`.

Storefront keys are managed **only** from the console — there is no admin screen and no API for them, by design, so no compromised admin session can mint one. `bagisto-api:generate-key` creates, `bagisto-api:key:manage` rotates, deactivates and reports, and `bagisto-api:key:maintain` handles the scheduled upkeep. See the [Storefront Key Management Guide](/api/storefront-api-key-management-guide).

**2. Make a REST request**

```bash
curl -X GET "https://your-domain.com/api/shop/products" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx"
```

**3. Or a GraphQL request**

```bash
curl -X POST "https://your-domain.com/api/graphql" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d '{
    "query": "query { products(first: 2) { edges { node { _id sku name formattedPrice } } } }"
  }'
```

Collections are Relay connections, so a list query always selects through `edges { node { … } }` — see [Identifiers](/api/graphql-api/identifiers) for why nodes carry both `id` and `_id`. A GraphQL `GET` that carries a `query` needs the key as well; only opening the playground does not.

### Key Facts

- **Public by nature** — the key travels in client code; treat it as identification, not a secret
- **Mostly read, with open writes** — see the table above for the writes it permits
- **Cacheable** — catalog responses can be cached; the open-form responses cannot
- **Rate limited** — a generated key defaults to 100 requests a minute, counted per key **and** per client IP (see [Rate Limiting](./rate-limiting))
- **Rejected two different ways** — a missing key is `401 missing_key`, a wrong, inactive or IP-blocked key is `403 invalid_key`

## 2. Customer APIs

**Best for:** anything tied to a customer account — profile, addresses, order history, wishlists, returns.

### The Basics

- **What you need:** the `X-STOREFRONT-KEY` header **and** `Authorization: Bearer <accessToken>`
- **What you get:** that customer's own data
- **Who can use it:** signed-in customers only
- **Good for:** mobile apps, customer portals, account pages

### How It Works

**Step 1: the customer signs in**

```bash
curl -X POST "https://your-domain.com/api/shop/customer/login" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass@123",
    "device_name": "iPhone 15",
    "client_type": "mobile"
  }'
```

`device_name` and `client_type` (`web`, `mobile`, `pos`, `desktop` or `other`) are optional; they label the session in the customer's own session list, which is what makes "sign out my other devices" useful.

**The answer:**

```json
{
  "tokenType": "Bearer",
  "accessToken": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 900,
  "accessTokenExpiresAt": "2026-10-23T10:15:00+00:00",
  "refreshToken": "88|7c1f4e2a9b...",
  "refreshTokenExpiresAt": "2026-11-22T10:00:00+00:00",
  "session": {
    "id": 41,
    "name": "iPhone 15",
    "clientType": "mobile",
    "expiresAt": "2027-01-21T10:00:00+00:00"
  },
  "customer": { "id": 1529, "firstName": "John", "lastName": "Doe", "email": "john@example.com" },
  "token": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...",
  "cartId": null,
  "success": true,
  "message": "You have logged in successfully"
}
```

Send **`accessToken`** as the Bearer, on REST and GraphQL alike. **`token`** repeats the same value for clients written against the old flow and will be removed — switch to `accessToken`. The legacy `apiToken` field no longer exists at all.

**Step 2: store both tokens**

Keep the access token *and* the refresh token in secure storage — never in source code, logs or URL query strings. See [Security Essentials](#security-essentials).

**Step 3: call the API**

```bash
curl -X GET "https://your-domain.com/api/shop/customer/profile" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -H "Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Step 4: refresh before it expires**

The access token lasts 15 minutes by default. Before it expires — or when a request answers `401` with `access_token_expired` — exchange the refresh token:

```bash
curl -X POST "https://your-domain.com/api/shop/customer/refresh" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d '{"refresh_token": "88|7c1f4e2a9b..."}'
```

Store **both** values the refresh returns. A refresh token works **once**: presenting a used one ends the whole session, which is the protection against a stolen token being replayed. Run one refresh at a time — a client that fires several in parallel will invalidate its own session.

### Session Management

A customer can see and end their own sessions: `GET /api/shop/customer/sessions` lists them, `DELETE /api/shop/customer/sessions/{id}` ends one, `POST /api/shop/customer/logout` ends the current one and `POST /api/shop/customer/logout-all` ends every one. An admin can also end a customer's sessions — see [Customers (Sessions & GDPR)](/api/workflows/admin/customers).

### What You Can Do

Signing in unlocks the customer's personal account:

- View and edit their profile, and delete the account
- Manage delivery addresses
- Create and manage wishlists, and compare products
- Place orders and read order history, invoices and downloadable products
- Write product reviews
- Request returns (RMA) and EU withdrawals
- Raise GDPR data requests
- Subscribe to or unsubscribe from the newsletter

Building a cart and checking out are **not** login-only — a guest can do both (see below). Signing in adds the account features above, and lets a guest cart be merged in.

### Key Facts

- **User-specific** — each customer sees only their own data; another customer's id answers `403`, and an id that does not exist answers `404`
- **Short-lived** — 15 minutes by default, with a 30-day refresh token; both are set under *Configuration → API → Customer Authentication*
- **Channel-bound** — a token is tied to the channel it was issued on; another channel's token answers `401 unauthenticated`
- **Not cacheable** — personal data should not be cached
- **Both headers** — the storefront key **and** the Bearer
- **Audited** — customer logins, failed logins, lockouts, refreshes, refresh token reuse, logouts and session endings are recorded under *Settings → API Audit* in the admin panel, with the token kind `customer_session`

### Guest Checkout — Order Without an Account

A guest can build a cart and place a full order with no customer account, using a **guest cart token** as the Bearer:

1. Call `POST /api/shop/cart` **without** an `Authorization` header. The answer carries `cartToken` — see [Create Cart](/api/rest-api/shop/cart/create-cart).
2. Send it as `Authorization: Bearer <cartToken>` **alongside** the `X-STOREFRONT-KEY` on every cart and checkout call.
3. Drive the [Cart](/api/workflows/shop/cart) and [Checkout](/api/workflows/shop/checkout) flows to place the order. No login needed.

The cart token stands in for a customer Bearer for the duration of that one cart, and nothing else: it reaches the cart and checkout operations, not the customer account.

If the guest later signs in, do not throw the cart away — pass the cart token as `guest_cart_token` on the login and the answer's `cartId` is the customer's merged cart. `POST /api/shop/cart/merge` does the same thing afterwards. A merge needs the **cart token**; a bare `cart_id` is not enough.

## 3. Admin APIs

**Best for:** back-office clients — dashboards, inventory tools, reporting, and server integrations.

There are two admin credentials, and which one you want depends on whether a person signs in.

| Client | Credential | How to get it |
|---|---|---|
| An app a person signs in to (web, mobile, POS, desktop) | **Access token** | `POST /api/admin/auth/login`, renewed with `POST /api/admin/auth/refresh` |
| A server integration (ERP, PIM, warehouse) | **API token** | *Settings → API Tokens* in the admin panel, or `php artisan bagisto-api:api-token:create` |

Neither carries permissions of its own. **Every request is checked against the role of the admin the token belongs to**, exactly as the admin panel would check it, and the role is read on every request — so revoking a permission takes effect immediately, and a token cannot outlive its admin's access.

Admin GraphQL clients POST to `/api/admin/graphql`. No storefront key anywhere on this surface.

### Signing In from an App

**Step 1: log in**

```bash
curl -X POST "https://your-domain.com/api/admin/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "SecurePass@123",
    "device_name": "Ops laptop",
    "client_type": "desktop"
  }'
```

A `200` carries the token pair, the session, the admin, and the role's `permissions` — which is what a client uses to decide which menus to render:

```json
{
  "tokenType": "Bearer",
  "accessToken": "eyJhbGciOiJFUzI1NiIsImtpZCI6Ii4uLiJ9...",
  "expiresIn": 900,
  "accessTokenExpiresAt": "2026-10-21T10:15:00+05:30",
  "refreshToken": "77|3f9c0d...",
  "refreshTokenExpiresAt": "2026-11-20T10:00:00+05:30",
  "session": { "id": 12, "name": "Ops laptop", "clientType": "desktop", "expiresAt": "2027-01-19T10:00:00+05:30" },
  "admin": { "id": 3, "name": "Example Admin", "email": "admin@example.com", "role": { "id": 1, "name": "Administrator", "permissionType": "all" } },
  "permissions": ["*"],
  "twoFactorRequired": false,
  "challengeToken": null
}
```

**Step 2: handle two-factor**

When the admin has two-factor authentication on, the login answers **`202`** instead: `twoFactorRequired: true`, a single-use `challengeToken` valid for 5 minutes, and every token field `null`. Send the challenge token with the code to finish:

```bash
curl -X POST "https://your-domain.com/api/admin/auth/two-factor" \
  -H "Content-Type: application/json" \
  -d '{
    "challenge_token": "41|9b1e7c...",
    "code": "123456"
  }'
```

Pass `backup_code` instead of `code` to use a recovery code. Five wrong codes revoke the challenge and the admin has to log in again. Branch on the **status** — `200` means you have tokens, `202` means you do not yet.

**Step 3: call the API**

```bash
curl -X GET "https://your-domain.com/api/admin/catalog/products" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJFUzI1NiIsImtpZCI6Ii4uLiJ9..."
```

```javascript
const res = await fetch('https://your-domain.com/api/admin/catalog/products', {
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  },
});
```

**Step 4: refresh, and know when to give up**

```bash
curl -X POST "https://your-domain.com/api/admin/auth/refresh" \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "77|3f9c0d..."}'
```

Refresh when a request answers `401 access_token_expired`, and store both new values. When the **refresh itself** answers `401 refresh_token_invalid`, the session is over — send the admin back to the login screen. As on the storefront, a refresh token works once and parallel refreshes end the session.

`POST /api/admin/auth/logout` ends the session, `POST /api/admin/auth/logout-all` ends every session of that admin, and `GET /api/admin/auth/sessions` lists them.

### API Tokens for Server Integrations

An API token acts as one admin user, with that admin's role, and it is **bound to a domain**. Create it in the admin panel or on the console — never through the API — and copy it when it is shown, because it is shown once.

```bash
php artisan bagisto-api:api-token:create \
  --admin=ops@example.com \
  --name=ERP \
  --domain=erp.example.com \
  --expires=2027-06-30
```

Three things decide whether it works:

1. **The admin's role.** Create or pick an admin whose role holds only what the integration needs. The token can never do more than that role.
2. **The domain.** In the default `dns` binding mode the request must come from an address the domain resolves to; the `origin` mode (*Configuration → API → Admin Authentication*) checks the `Origin` or `Referer` host instead. A request from anywhere else answers `403 api_token_domain_mismatch`. In `dns` mode, restrict the trusted proxies at the edge so a client address cannot be forged with `X-Forwarded-For`.
3. **The expiry.** Pass `--expires=never` — or leave it off while *Allow API Tokens Without Expiry* is on, which is the default — for a token that lasts until it is revoked.

An API token has **no refresh**. On `401 api_token_expired` or `401 api_token_revoked`, create a new one. It also cannot call the session operations — logout, logout-all, the session list and `PUT /api/admin/account` all answer `403 access_token_required`, because those belong to a signed-in person rather than to a machine.

### Permissions

Admin reads are gated as tightly as writes. An endpoint needs the same ACL key as the matching admin screen — `catalog.products`, `customers.customers`, `sales.orders.view`, `settings.channels`, `reporting.sales`, `dashboard`, and so on. A resource that is missing from the permission map is refused with `403` rather than left open.

Granting follows the admin panel: a role can only be created or changed with permissions the calling admin already holds, an admin can only be given a role whose permissions the caller holds, and an API token can only be created for another admin with `settings.api.tokens.manage_others`. An admin whose role lacks the permission for an order action gets `403` *before* any order-state rule is checked, so a `403` here means "not allowed", never "not allowed yet".

`GET /api/admin/account` reports `tokenKind`, `tokenId` and `tokenExpiresAt`, which is the simplest way for a client to discover which kind of credential it is holding.

### Signing Keys

Both admin token families, and the customer tokens, are ES256-signed JWTs. The installer creates the key pair under `storage/app/private/bagisto-api/jwt/`, with the private key at mode `0600`.

That directory is **per server**. On more than one node, or a container image rebuilt on deploy, supply the same pair through the environment instead:

```dotenv
BAGISTO_API_JWT_PRIVATE_KEY="-----BEGIN EC PRIVATE KEY-----\n...\n-----END EC PRIVATE KEY-----"
BAGISTO_API_JWT_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----"
```

Both accept PEM or base64-encoded PEM, and the key must be on the P-256 curve. **If the keys are lost, every access token and API token stops verifying**: apps have to log in again and every API token has to be created again.

To rotate the stored keys, run `php artisan bagisto-api:jwt-keys --rotate`. Issued tokens keep working, and API tokens signed by the old key are listed; `--reissue-api-tokens` signs them again and prints each new token once, for the integrations to switch to. With environment keys, set the new pair and move the old public key into `BAGISTO_API_JWT_PREVIOUS_PUBLIC_KEYS`, a JSON object of key id to PEM.

### What You Can Do

Subject to the role, the Admin API covers every admin menu: products, categories and attributes; inventory and stock; customers, groups and reviews; orders, invoices, shipments and refunds; marketing rules, coupons and campaigns; CMS pages; reports; configuration; and admin users and roles.

### Key Facts

- **Admin-only** — no storefront key, and the shop and admin GraphQL endpoints do not share a schema
- **Two credentials** — a short-lived access token for people, a domain-bound API token for machines
- **Role-based** — what a token can do is exactly what its admin's role allows, re-checked every request
- **Server-side only** — neither admin credential belongs in a browser bundle
- **Rate limited** — per admin for sign-in sessions, per token for API tokens

## Authentication Summary Table

| Surface | Use case | Headers required | Login needed |
|---|---|---|---|
| **Public** | Browse the catalog, contact form, newsletter, registration | `X-STOREFRONT-KEY` only | No |
| **Guest checkout** | Cart and checkout without an account | `X-STOREFRONT-KEY` + `Authorization: Bearer <cartToken>` | No |
| **Customer** | Profile, addresses, order history | `X-STOREFRONT-KEY` + `Authorization: Bearer <accessToken>` | Customer login |
| **Admin app** | Any admin screen | `Authorization: Bearer <accessToken>` | Admin login |
| **Server integration** | Unattended admin work | `Authorization: Bearer <API token>` | No — the token is issued out of band |

### Credential Lifetimes

| Credential | Sent as | Default lifetime | How to renew |
|---|---|---|---|
| **Storefront key** | `X-STOREFRONT-KEY` | None — a generated key has no expiry | Rotate it (a rotated key is valid 12 months) |
| **Guest cart token** | `Authorization: Bearer` | Lives with its cart | Create a new cart |
| **Customer access token** | `Authorization: Bearer` | **15 minutes** | `POST /api/shop/customer/refresh` |
| **Customer refresh token** | Request body | **30 days**, single use | Issued fresh by every refresh |
| **Admin access token** | `Authorization: Bearer` | **15 minutes** | `POST /api/admin/auth/refresh` |
| **Admin refresh token** | Request body | **30 days**, single use | Issued fresh by every refresh |
| **Admin API token** | `Authorization: Bearer` | Until its expiry date, or until revoked | No refresh — create a new token |

The access-token, refresh-token and absolute session lifetimes (90 days by default) are all configurable, under *Configuration → API → Admin Authentication* and *→ Customer Authentication*.

The rule of thumb: **refresh on `access_token_expired`, re-authenticate on anything else.** A `401` that is not an expired access token means the session or the token is gone, and retrying with the same credential will not help.

### Optional Context Headers

Alongside the authentication headers, these control the locale, currency and channel the response is built for:

| Header | Purpose | Example | Fallback |
|---|---|---|---|
| `X-LOCALE` | Return content in a specific locale | `fr` | The channel's default locale |
| `X-CURRENCY` | Return prices in a specific currency | `EUR` | The channel's base currency |
| `X-CHANNEL` | Use a specific sales channel | `default` | The default channel |

A locale or currency the store does not have is **not** an error: the API falls back to the default, so a response in the wrong language means the value was never applied rather than rejected. Verify against the store's configured locales and currencies before concluding a translation is missing.

An unknown `X-CHANNEL`, on the other hand, **is** an error — `400` with `invalid_channel`. Earlier releases ignored it. For more detail, see the [GraphQL Introduction](/api/graphql-api/introduction#choosing-a-locale-currency-and-channel).

## Common Patterns

### Public Request

```bash
curl -X GET "https://your-domain.com/api/shop/products" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx"
```

### Customer Request

```bash
curl -X POST "https://your-domain.com/api/shop/customer-addresses" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -H "Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -d '{"firstName": "John", "lastName": "Doe", "address": "123 Main St"}'
```

### Admin Request

```bash
curl -X GET "https://your-domain.com/api/admin/catalog/products" \
  -H "Authorization: Bearer eyJhbGciOiJFUzI1NiIsImtpZCI6Ii4uLiJ9..."
```

## Security Essentials

**Do this:**

- Use HTTPS in production; local development over `http://localhost` is fine
- Store the refresh token as carefully as the access token — it is the longer-lived of the two
- Refresh on `access_token_expired`, and send the user to sign in again on `refresh_token_invalid`
- Run **one** refresh at a time; parallel refreshes end the session
- Keep both admin credentials server-side — neither belongs in a browser bundle
- Scope an API token's admin role, and its domain, to what the integration actually needs
- Label sessions with `device_name` and `client_type` so a customer or admin can recognise and end the right one

**Don't do this:**

- Don't hardcode tokens in source code, or commit `.env`
- Don't log tokens or keys
- Don't send tokens in URL query parameters
- Don't reuse one token across environments
- Don't retry a `401` with the same credential — work out which code it was first
- Don't treat the storefront key as a secret; it is public by design, so protect the open forms with your own abuse controls

## Troubleshooting Authentication Issues

### Storefront Key Rejected

| Status | Body | Meaning |
|---|---|---|
| `401` | `{"error": "missing_key"}` | The `X-STOREFRONT-KEY` header did not arrive |
| `403` | `{"error": "invalid_key"}` | A key was sent but is wrong, inactive, expired, or blocked by its IP allowlist |
| `429` | `{"error": "rate_limit_exceeded"}` | The key is over its limit; wait for `Retry-After` seconds |

A `403` here is about the key, not about permissions. Check the header name is exactly `X-STOREFRONT-KEY` — hyphens, not underscores — then confirm the key is active:

```bash
php artisan bagisto-api:key:manage status --key="Your Key"
```

### Reading a 401 or 403

Both surfaces return a machine-readable code: in the `error` field on REST, and in `extensions.code` on GraphQL. **Branch on the code, never on the message text** — messages are localised.

| Code | Status | What it means | What to do |
|---|---|---|---|
| `access_token_expired` | `401` | The access token is past its expiry | Refresh, then retry the request |
| `unauthenticated` | `401` | No token, a forged one, a revoked session, or another channel's token | Sign in again |
| `refresh_token_invalid` | `401` | The refresh token is used, expired or unknown | Sign in again |
| `api_token_expired` | `401` | An admin API token passed its expiry date | Create a new API token |
| `api_token_revoked` | `401` | An admin API token was revoked | Create a new API token |
| `api_token_domain_mismatch` | `403` | The request did not come from the token's domain | Call from the bound domain, or re-bind the token |
| `access_token_required` | `403` | An API token called a session-only operation | Use a signed-in access token for that call |
| `invalid_credentials` | `401` | Wrong email or password | The message is the same whether or not the account exists, by design |
| `account_inactive` / `account_unverified` | `403` | The account exists but cannot sign in | Activate it, or verify the email |
| `too_many_login_attempts` | `429` | Five failed logins for this email and address | Wait for `Retry-After` seconds |
| `too_many_refresh_requests` | `429` | More than ten refreshes a minute for this session | Wait, and refresh once rather than on every request |
| `rate_limit_exceeded` | `429` | The credential is over its per-minute limit | Wait for `Retry-After` seconds — see [Rate Limiting](./rate-limiting) |

On the Shop API a plain `403` with no code usually means you called a customer-scoped endpoint with only the storefront key, or with a token belonging to a different customer — a customer can only ever act on their own records. On the Admin API it means the role lacks the permission the operation needs; see [Permissions](#permissions).

### Registration Returns `token: null`

That is not a failure. When email verification is switched on, registration answers with `token: null` and a message asking the customer to verify their address. They sign in after verifying.

## Related Documentation

- [Storefront Key Management](./storefront-api-key-management-guide) — generate, rotate and revoke storefront keys
- [Rate Limiting](./rate-limiting) — the limits each credential carries, and the headers that report them
- [Status Codes](./errors) — every status and error-body shape
- [REST API Guide](/api/rest-api/introduction) — the REST surface
- [GraphQL API Guide](/api/graphql-api/introduction) — the GraphQL surface
