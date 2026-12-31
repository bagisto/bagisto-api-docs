# REST API - Introduction

This page is the starting point for the Bagisto REST API: the base URLs, the headers every request
carries, how credentials work, how collections page, and how linked resources are addressed. Read it
once before the per-endpoint pages — everything they show assumes the conventions described here.

The API is built on **API Platform** and **Laravel**, and ships two separate surfaces: a storefront
API under `/api/shop` and an administrative API under `/api/admin`. Each has its own OpenAPI
document, its own credentials, and its own Swagger UI.

## Endpoints and Requests

Every REST endpoint follows this pattern:

```
https://{your-domain.com}/api/{surface}/{resource}
```

`{surface}` is `shop` or `admin`; `{resource}` is a kebab-case noun, plural for a collection. A
non-CRUD action is a kebab-case verb after the resource — `POST /api/shop/customer-orders/{id}/cancel`
— and bulk actions are `mass-delete` and `mass-update-status`. Path parameters are snake_case
(`{product_id}`, `{country_id}`).

### Common Endpoint Patterns

| Pattern | Example | Purpose |
|---------|---------|---------|
| `GET /api/{surface}/{resource}` | `GET /api/shop/products` | List resources with pagination |
| `GET /api/{surface}/{resource}/{id}` | `GET /api/shop/products/1` | Retrieve a specific resource |
| `POST /api/{surface}/{resource}` | `POST /api/shop/customers` | Create a new resource |
| `PUT /api/{surface}/{resource}/{id}` | `PUT /api/admin/catalog/products/1` | Update a resource |
| `DELETE /api/{surface}/{resource}/{id}` | `DELETE /api/admin/catalog/products/5` | Delete a resource |

## What REST Means Here

REST (Representational State Transfer) is an architectural style for building web services over HTTP.
It gives you a stateless interface built from standard methods, which is what makes the API usable
from any language without a client library.

**What this API gives you:**

- **Standard HTTP methods** — `GET`, `POST`, `PUT` and `DELETE` carry the whole surface.
- **Plain JSON** — collections are JSON arrays and single resources are JSON objects; there is no
  envelope to unwrap.
- **Mobile-ready authentication** — short-lived JWT access tokens with refresh tokens, so a device
  stays signed in without storing a password.
- **Generated OpenAPI documents** — the Swagger UI and the raw specification are generated from the
  same resource metadata the API serves, so they cannot drift from the code.
- **Consistent naming** — kebab-case paths, camelCase payload fields, snake_case path parameters
  across both surfaces.

## The Two Surfaces

### Shop API — the Storefront

The public-facing API a storefront, mobile app or kiosk calls:

- Product browsing, search and filtering
- Categories, attributes, channels, currencies and locales
- Cart and checkout
- Customer registration, authentication and profile
- Orders, invoices, shipments and returns
- Reviews, wishlist and compare

### Admin API — the Back Office

The administrative API a back-office app, ERP or PIM calls:

- Product and category management
- Customer and customer-group administration
- Order management, invoices, shipments and refunds
- Inventory sources and stock
- Store configuration, channels, locales, currencies and tax
- Reporting and dashboards

## Quick Start

### 1. Install the Package

See the [Setup Guide](/api/setup).

### 2. Create a Storefront Key

Every Shop API request needs one:

```bash
php artisan bagisto-api:generate-key --name="Web Storefront"
```

The command prints a `pk_storefront_…` key once. Store it; it is not shown again.

### 3. Open Swagger UI

The Swagger UI is enabled by default. The switch is `swagger_ui.enabled` in
`config/api-platform.php`.

- [Shop API Swagger](https://api-demo.bagisto.com/api/shop)
- [Admin API Swagger](https://api-demo.bagisto.com/api/admin)

## Base Paths

| Surface | Base path | Credential |
|----------|-----------|---------|
| Shop API | `/api/shop/` | `X-STOREFRONT-KEY`, plus a customer or guest cart bearer token on scoped routes |
| Admin API | `/api/admin/` | An admin access token or an API token, as a bearer |

## HTTP Methods

| Method | Purpose | Use case |
|--------|---------|----------|
| `GET` | Retrieve resources | Fetch a single resource or a collection |
| `POST` | Create a resource, or run an action | Register, add to cart, place an order, mass actions |
| `PUT` | Update a resource | Replace the fields you send on an existing resource |
| `DELETE` | Remove a resource | Delete a resource, or clear a collection |

`PATCH` is used by exactly one operation, `PATCH /api/shop/reviews/{id}`. Everything else updates
with `PUT`, which applies the fields in the body and leaves the rest untouched.

## Common Headers

Every Shop API call must carry a storefront key. Authentication, scoping and content negotiation are
all controlled through HTTP headers — there are no query parameters for any of them.

| Header             | Required          | Purpose                                                      | Example                                          |
|--------------------|-------------------|--------------------------------------------------------------|--------------------------------------------------|
| `Accept`           | Yes               | Expected response format                                     | `application/json`                               |
| `Content-Type`     | On `POST`/`PUT`   | Request payload format                                       | `application/json`                               |
| `X-STOREFRONT-KEY` | **Yes** (Shop API) | Identifies the calling storefront — every Shop endpoint requires it | `pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` |
| `Authorization`    | Scoped routes     | A customer access token on customer routes (orders, addresses, profile), or a guest cart token on cart routes | `Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9…`   |
| `X-Locale`         | No                | Override request locale (falls back to channel default)      | `en`, `fr`, `ar`                                 |
| `X-Channel`        | No                | Override the channel scope (falls back to current channel)   | `default`                                        |
| `X-Currency`       | No                | Override response currency (falls back to channel default)   | `USD`, `EUR`, `INR`                              |

### The Storefront Key

The storefront key identifies the *application* calling the API, not the shopper. It is required on
every `/api/shop/*` request, including public catalog reads, and on every GraphQL operation except
introspection.

Create one with the installer (`php artisan bagisto-api-platform:install`) or at any time with:

```bash
php artisan bagisto-api:generate-key --name="My Mobile App" --rate-limit=100
```

The playground reads its own key from `STOREFRONT_PLAYGROUND_KEY` in `.env`. Rotate, deactivate and
audit keys from the console — there is no admin screen for storefront keys:

```bash
php artisan bagisto-api:key:manage rotate --key="My Mobile App"
php artisan bagisto-api:key:manage deactivate --key="My Mobile App" --reason="Rotated"
php artisan bagisto-api:key:manage status
```

Three answers tell you the key, rather than the shopper, is the problem:

| Status | `error` | Meaning |
|--------|---------|---------|
| `401` | `missing_key` | No `X-STOREFRONT-KEY` header was sent |
| `403` | `invalid_key` | The key is unknown, inactive, or used from an IP address it does not allow |
| `429` | `rate_limit_exceeded` | The key is over its per-minute limit; `retry_after` and the `Retry-After` header say how long to wait |

Each key carries its own rate limit — 100 requests per minute by default, counted per client IP so
one shopper cannot spend the budget every visitor shares. Successful responses carry
`X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset`, where `Reset` is the seconds
left in the current window rather than a Unix timestamp.

### Customer and Cart Tokens

A storefront key is not a customer credential. Routes scoped to a signed-in customer need an
**access token**, and guest cart routes need a **guest cart token**; both travel in `Authorization`.

- `POST /api/shop/customer/login`, `POST /api/shop/customers` and
  `POST /api/shop/customer/social-login` return `accessToken` (an ES256 JWT, 15 minutes by default)
  and `refreshToken` (30 days by default, single use).
- Exchange the refresh token at `POST /api/shop/customer/refresh` before the access token expires, or
  when a request answers `401` with `error: "access_token_expired"`. The refresh call needs the
  storefront key only — no bearer.
- An access token is tied to the channel it was issued on.
- `POST /api/shop/cart` sent without an `Authorization` header returns a guest `cartToken`; send that
  as the bearer on cart and checkout calls.

The login answer carries `accessToken` and `refreshToken`. The legacy `apiToken` field is no longer returned. Full detail is on
[Authentication](/api/rest-api/authentication).

### `X-Locale`, `X-Channel` and `X-Currency`

These three headers control the *scope* of the response. They are independent — you can set any
combination:

- `X-Channel` switches catalog and channel scope (different products, different inventory). An
  unknown channel code is refused with `400` and `error: "invalid_channel"`; it is not ignored.
- `X-Locale` switches translation locale (product names, category labels, attribute labels).
- `X-Currency` switches currency formatting on `formattedPrice`, `formattedSpecialPrice` and the
  rest, and influences cart totals.

If a header is omitted, the API falls back to the **default for the current channel** (configured in
admin → Channels). When a non-default value is sent, the `SetLocaleChannel` middleware swaps the
active scope for the rest of the request.

## Authorizing in Swagger UI

The Swagger playground (`/api/shop`, `/api/admin`) has **a single global "Authorize" button at the
top of the page**. There is no per-endpoint auth UI — every endpoint reuses the credentials you set
there.

### Setting Credentials

1. Click **Authorize** at the top of the page.
2. Fill in the scheme your call needs. The Shop document declares three:
   - `storefrontKey (apiKey)` — your `pk_storefront_…` key. **Required for every Shop request**,
     including public catalog endpoints.
   - `customerToken (http, Bearer)` — the `accessToken` from login, *without* the `Bearer ` prefix.
     Needed for customer-scoped endpoints such as `/customer-orders`, `/customer-addresses` and
     `/customer/profile`.
   - `guestCartToken (http, Bearer)` — the `cartToken` from `POST /api/shop/cart`, for working on a
     guest cart.

   The Admin document declares two, `adminAccessToken` and `adminApiToken`; both are bearer tokens.
3. Click **Authorize**, then **Close**.

The values are kept for the browser session and attached to every request you trigger from the page.

In local development you can have the Shop playground send the key for you by setting
`API_PLAYGROUND_AUTO_INJECT_STOREFRONT_KEY=true`. Leave it off anywhere reachable from outside — it
hands the key to every visitor.

### Changing or Clearing Credentials

Switching between accounts (testing as a different customer, for instance) is manual — the playground
does not refresh tokens for you:

1. Click **Authorize** again.
2. Click **Logout** next to the credential you want to change, which clears it.
3. Paste the new value and click **Authorize** → **Close**.

To clear everything, log each credential out, or reload the page in a fresh tab.

## IRIs and Linked Resources

Bagisto's REST API is built on **API Platform**, which follows the
[HATEOAS](https://en.wikipedia.org/wiki/HATEOAS) principle: instead of embedding every related
resource inline, responses expose **IRIs** (Internationalized Resource Identifiers — server-relative
URL strings) that the client dereferences on demand.

### What an IRI Looks Like

An IRI is a path string in the same API namespace:

```
/api/shop/attribute-translations/23
/api/shop/categories/4
/api/shop/products/42/customer-group-prices
```

`GET` it directly to retrieve the resource — no special parser, no envelope:

```bash
curl "https://your-domain.com/api/shop/attribute-translations/23" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
```

::: warning Every stored IRI changed in v3.0.0-beta1
Generated path segments moved from snake_case to kebab-case — the segment once spelled
`attribute_translations` is now `attribute-translations`, and every other generated segment follows
the same rule. Because that segment also builds the GraphQL `id` and the JSON-LD `@id`, **every
stored identifier from an earlier release is stale**. Re-fetch them; do not rewrite them by hand.
:::

### Where IRIs Appear

Three patterns show up in responses:

1. **Inline objects** — the most commonly needed related data is already expanded:
   ```json
   "translation": { "id": 1, "attributeId": 1, "locale": "en", "name": "SKU" }
   ```
   No follow-up call needed.

2. **IRI strings** — for "the rest of the locales" or "the rest of the relation":
   ```json
   "translations": [
     "/api/shop/attribute-translations/1",
     "/api/shop/attribute-translations/86"
   ]
   ```
   Each entry resolves on its own — `GET <iri>` returns that single resource.

3. **Inline arrays of objects** — when a relation is small or always needed inline (an attribute's
   options, an order's items), the related objects come back in full, with no IRIs.

The same field can be inline on one resource and an IRI on another. This is deliberate: payload size
is balanced against how often a client needs the data.

### Why Follow IRIs Instead of Building URLs

- **Stability** — the API can change a route prefix or restructure a sub-resource without breaking
  clients that follow links rather than assemble them. The v3.0.0-beta1 kebab-case move is exactly that
  kind of change.
- **No guessing** — you never have to work out how a sub-resource URL is spelled; the server hands
  you the exact string.
- **Discoverability** — every related resource is reachable from its parent, so a client can crawl
  the graph.

### Rule of Thumb

- Need a field that is already inline → use it.
- Need data behind an IRI → `GET` the IRI as-is, with the same headers (storefront key, and any
  locale, channel or currency override).
- Don't build a route from an id unless the endpoint is documented with a fixed URL pattern, such as
  `/api/shop/products/{id}` or `/api/shop/categories/{id}`.

## Pagination

Every collection endpoint — `GET /api/shop/products`, `/api/shop/categories`, `/api/shop/attributes`,
`/api/shop/customer-orders` and the rest — returns a JSON **array**, not an envelope. Paging metadata
comes back as **response headers**, so the array can be rendered directly.

### Query Parameters

| Parameter   | Type    | Default | Description                                          |
|-------------|---------|---------|------------------------------------------------------|
| `page`      | integer | `1`     | Page number (1-based)                                |
| `per_page`  | integer | `10`    | Items per page. Use this snake_case name — `itemsPerPage` is not accepted. |

Most collections default to 10 items and cap at 50, from `pagination_items_per_page` and
`pagination_maximum_items_per_page` in `config/api-platform.php`. A few resources set their own
window because of how they are used: products default to 30, storefront sections to 50 (max 100), and
countries accept up to 300 so the whole list fits in one call. The per-endpoint pages state the
window that applies.

### Response Headers

| Header           | Type    | Description                                          |
|------------------|---------|------------------------------------------------------|
| `X-Total-Count`  | integer | Total items across **all** pages                     |
| `X-Page`         | integer | Current page (1-based)                               |
| `X-Per-Page`     | integer | Items returned on this page                          |
| `X-Total-Pages`  | integer | Total number of pages (`ceil(X-Total-Count / X-Per-Page)`) |

### Example

Request:

```
GET /api/shop/products?page=2&per_page=20
```

Response headers:

```
HTTP/1.1 200 OK
X-Total-Count: 137
X-Page: 2
X-Per-Page: 20
X-Total-Pages: 7
```

Response body: a JSON array of 20 product objects, or fewer on the last page.

### Building a Pager

```js
const res = await fetch(`${BASE_URL}/products?page=${page}&per_page=20`, { headers });
const items = await res.json();
const total = Number(res.headers.get('X-Total-Count'));
const pages = Number(res.headers.get('X-Total-Pages'));
```

`items` is an array — render it directly.

### Notes

- Asking for a `page` beyond `X-Total-Pages` returns an empty array `[]` with `200 OK`, not a `404`.
- Single-resource endpoints (`GET /…/{id}`) do not paginate and do not emit these headers.
- Reading the headers from a browser needs them exposed to JavaScript; `Access-Control-Expose-Headers`
  is part of your CORS configuration, not something the API sets for you.

## Working with Carts as a Guest

A guest shopper has no customer token and cannot rely on session cookies — every request stands
alone. The cart is identified by a **guest cart token**, so the flow is always: create the cart, then
send its token as the bearer.

### 1. Create the Cart

Call `POST /api/shop/cart` with the storefront key and **no** `Authorization` header:

```bash
curl -X POST "https://your-domain.com/api/shop/cart" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
  -d '{}'
```

`201 Created` carries the new cart with its token:

```json
{
  "id": 6891,
  "cartToken": "81975c94-4d61-4be8-b2f9-3562d58e646c",
  "customerId": null,
  "channelId": 1,
  "itemsCount": 0,
  "items": [],
  "subtotal": 0,
  "grandTotal": 0,
  "formattedGrandTotal": "$0.00",
  "sessionToken": "81975c94-4d61-4be8-b2f9-3562d58e646c",
  "isGuest": true
}
```

Store `cartToken` client-side (cookie, `localStorage` or the mobile keychain).

::: tip The same call serves both shoppers
With a customer access token in `Authorization`, `POST /api/shop/cart` returns that customer's active
cart instead, creating one if there is none. `GET /api/shop/cart` reads the cart of whichever token
you send.
:::

### 2. Send the Token on Every Cart Call

The guest cart token is a bearer token, not a body field:

```bash
curl -X POST "https://your-domain.com/api/shop/cart/items" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
  -H "Authorization: Bearer 81975c94-4d61-4be8-b2f9-3562d58e646c" \
  -d '{"productId": 42, "quantity": 1}'
```

The same bearer carries through the rest of the cart and checkout operations — `/api/shop/cart/items`,
`/api/shop/cart/coupon`, `/api/shop/cart/addresses`, `/api/shop/cart/shipping-methods`,
`/api/shop/cart/payment-methods` and `/api/shop/cart/place-order`.

### 3. Hand the Cart Over at Login

A signed-in customer needs no cart token: their cart is identified by the access token they already
send. To carry a guest cart across the sign-in, either pass `guest_cart_token` in the login body, or
call `POST /api/shop/cart/merge` afterwards with the customer token:

```bash
curl -X POST "https://your-domain.com/api/shop/cart/merge" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
  -H "Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9…" \
  -d '{"guest_cart_token": "81975c94-4d61-4be8-b2f9-3562d58e646c"}'
```

`guest_cart_token` is required — a bare `cart_id` is not enough. `cart_id` is optional, and when sent
it has to name the cart the token belongs to.

Full request and response shapes are on [Create Cart](/api/rest-api/shop/cart/create-cart) and
[Add to Cart](/api/rest-api/shop/cart/add-to-cart).

## What's Next?

- 🛍️ [Shop API Resources](/api/rest-api/shop-resources) — every storefront catalog and store-data resource
- 🛒 [Cart & Checkout](/api/rest-api/shop/cart/) — cart, coupons, addresses and order placement
- 👤 [Customer Management](/api/rest-api/shop/customers/) — registration, profiles and addresses
- 📦 [Products](/api/rest-api/shop/products/) — catalog listing, search and product detail
- 🔐 [Authentication Guide](/api/rest-api/authentication) — storefront keys, access tokens and refresh
- 💡 [Best Practices](/api/rest-api/best-practices) — performance, resilience and security

## Support & Resources

- 🌐 [Shop API Swagger UI](https://api-demo.bagisto.com/api/shop)
- 🌐 [Admin API Swagger UI](https://api-demo.bagisto.com/api/admin)
- 💬 [Community Forum](https://forums.bagisto.com)
- 🐛 [Issue Tracker](https://github.com/bagisto/bagisto-api/issues)
- 📧 [Contact Support](https://bagisto.com/en/contacts/)

---
