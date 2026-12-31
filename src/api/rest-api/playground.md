# Interactive Playground Guide

Bagisto ships **Swagger UI** for the REST API — every operation listed with its parameters, request
body, security requirements and response schema, and a **Try it out** button that fires the real
call. This page shows where to open each surface, how to give it credentials, and how to read what
comes back. It is the fastest way to check a payload before writing client code.

## Two Playgrounds, One per Surface

The shop and admin APIs are documented separately, because they authenticate differently and share
no operations.

| Playground | URL | Operations |
|---|---|---|
| Shop | `https://your-domain.com/api/shop` | 195 operations across 170 paths — catalog, cart, checkout, customer account |
| Admin | `https://your-domain.com/api/admin` | 363 operations across 239 paths — orders, catalog management, customers, settings |

`https://your-domain.com/api` lists both and links to each, along with the GraphQL endpoint and its
[playground](/api/graphql-api/playground).

## Authenticating

The two surfaces need different credentials, and Swagger UI surfaces them in two places — this is
the part that trips people up.

### Shop — a Key Everywhere, a Bearer Where a Customer or Cart Is Involved

Every shop operation declares `X-STOREFRONT-KEY` both as a **security scheme** (`storefrontKey`) and
as a header parameter, so it appears in the **Authorize** dialog *and* as an editable field in each
operation's **Try it out** form. Filling either works; the dialog applies to every operation at once.

If the store sets `API_PLAYGROUND_AUTO_INJECT_STOREFRONT_KEY=true`, the page injects its configured
`STOREFRONT_PLAYGROUND_KEY` into every request and you can ignore the field — the banner at the top
tells you which mode you are in. With auto-injection off, which is the default, paste your own key or
requests come back `401 missing_key`. Leave it off on any publicly reachable environment: it hands
the key to every visitor.

The **Authorize** dialog also lists the two bearer schemes the shop API accepts:

| Scheme | What to paste |
|---|---|
| `storefrontKey` | The storefront API key |
| `customerToken` | The `accessToken` from `POST /api/shop/customer/login` |
| `guestCartToken` | The `cartToken` from `POST /api/shop/cart`, to act as a guest |

Each operation lists exactly which of the three it accepts, so the security block on the operation is
the authoritative answer to "what does this call need".

The shop page only persists what you entered across reloads when auto-injection is on. Otherwise a
refresh clears it — including the access token, which lasts 15 minutes anyway.

### Admin — Bearer Only

Admin operations take no storefront key at all. Click **Authorize** and paste one of:

| Scheme | What to paste |
|---|---|
| `adminAccessToken` | The `accessToken` from `POST /api/admin/auth/login` — for the session operations and anything a person does |
| `adminApiToken` | An API token from *Settings → API Tokens* — for integration-style calls |

The admin page **persists** authorization, so the token survives a reload. An access token still
expires after 15 minutes by default: when calls start answering `401 access_token_expired`, run
`POST /api/admin/auth/refresh` and paste the new access token. The session operations
(`/auth/logout`, `/auth/logout-all`, `/auth/sessions` and `PUT /api/admin/account`) refuse an API
token with `403 access_token_required`.

The `<id>|<secret>` Integration tokens of earlier releases no longer exist — see
[Admin Authentication](/api/rest-api/admin/authentication).

## Trying a Request

1. Open the surface you need and use the **filter** box at the top to find an operation by path or
   tag.
2. Expand it — parameters, request body schema, the security it accepts, and every documented
   response are listed.
3. Click **Try it out**, fill the fields, and **Execute**.
4. Swagger shows the response body, status, headers, and the equivalent **curl** command, which is
   the quickest way to move a working call into a terminal or a script.

The server selector at the top is preset to the surface you opened (`/api/shop` or `/api/admin`);
leave it alone unless you are pointing at a different host.

## The Raw OpenAPI Document

Each surface publishes its own machine-readable document:

| Surface | Document URL |
|---|---|
| Shop | `https://your-domain.com/api/shop/docs` |
| Admin | `https://your-domain.com/api/admin/docs` |

Import either into Postman, Insomnia or a client generator to get a full request collection without
hand-writing anything. Both are plain OpenAPI 3 JSON.

To generate the same files offline — no running server needed — use the export command, which also
writes the GraphQL SDL:

```bash
php artisan bagisto-api-platform:export-schema
```

## Reading Errors

REST signals failure with the status code, and Swagger UI shows it alongside the body.

| Status | Body | What it means |
|---|---|---|
| `401` | `{"error": "missing_key"}` | No `X-STOREFRONT-KEY` — fill the field or enable auto-injection |
| `401` | `{"error": "access_token_expired"}` | The pasted access token is past its expiry — refresh it and paste the new one |
| `401` | `{"error": "unauthenticated"}` | The Bearer is missing, forged, revoked, or belongs to another channel — sign in again |
| `401` | `{"error": "invalid_credentials"}` | A login was refused; the message never says whether the email exists |
| `403` | `{"error": "invalid_key"}` | The storefront key is unknown, deactivated, or not allowed from this address |
| `403` | `{"error": "access_token_required"}` | A session operation was called with an admin API token |
| `403` | Problem-details body | Authenticated, but not allowed — a role missing the ACL key, or another customer's record |
| `422` | Validation details | The request reached the operation and was rejected — read the field errors |
| `429` | `{"error": "rate_limit_exceeded"}` | Rate limit hit; wait for `Retry-After` seconds. See [Rate Limiting](/api/rate-limiting) |

A `401` that says `missing_key` is about the storefront key; one that names a token is about the
Bearer. They are separate credentials, and most customer operations need both.

## Getting More From the Page

- **Filter by tag, not just path.** Operations are grouped the way the admin panel is — the admin
  surface uses tags such as `Admin Sales: Orders` and `Admin Catalog: Products`, and the shop surface
  plain nouns such as `Products`, `Cart` and `Customer Authentication` — so filtering by menu name
  finds a whole feature at once. These tags are also the folder names in the Postman collections.
- **Read the response schema before the example.** Examples show one shape; the schema lists every
  field the operation can return, including the ones that are null in the sample.
- **Read the security block.** It is the shortest answer to which credential an operation needs, and
  it is generated from the code rather than written by hand.
- **Copy the curl, not the URL.** The generated curl carries the headers you configured, which is
  what makes it reproducible outside the browser.
- **Watch the paging headers.** Collection responses carry `X-Total-Count`, `X-Page`, `X-Per-Page`
  and `X-Total-Pages`; Swagger shows them under the response body. See
  [Pagination](/api/pagination).

## Prefer GraphQL?

The same store serves a GraphQL schema with its own in-browser editor — see the
[GraphQL Playground Guide](/api/graphql-api/playground).

## Related Documentation

- [Authentication](/api/rest-api/authentication) — the credential model
- [Admin Authentication](/api/rest-api/admin/authentication) — the admin login, refresh and API token flows
- [Integration Guides](/api/integrations) — client code once the request works
- [Status Codes](/api/errors) — the full status and error-body reference
- [Pagination](/api/pagination) — `page`, `per_page`, and the response headers
