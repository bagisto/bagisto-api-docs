# Testing & Debugging

How to exercise the Bagisto API by hand and work out why a call failed. Almost everything here applies to **both transports** — the tools are the same, and only the way each one reports failure differs.

## The One Difference that Matters

REST puts the verdict in the **HTTP status**. GraphQL answers `200` almost always and puts the verdict in a top-level **`errors` array**.

```json
{
  "errors": [
    { "message": "Cannot query field \"nam\" on type \"Product\"." }
  ],
  "data": null
}
```

A client — or a test — that checks only `response.ok` will record that as a success. Whatever tool you use below, assert on `errors` for GraphQL and on the status for REST.

## In-Browser Playgrounds

Both surfaces ship an interactive editor, and they are the fastest way to confirm a payload before writing code.

| Transport | Storefront | Admin |
|---|---|---|
| REST (Swagger UI) | `/api/shop` | `/api/admin` |
| GraphQL playground | `/api/graphiql` | `/api/admin/graphiql` |

Note the asymmetry: the storefront playground is at `/api/graphiql`, not under `/api/shop`. Opening it needs no credential; sending a query does.

Full walkthroughs: [REST Playground Guide](/api/rest-api/playground) and [GraphQL Playground Guide](/api/graphql-api/playground).

The machine-readable schemas live alongside them — adding `/docs` to either REST surface returns its OpenAPI document, and GraphQL introspection works without any credential. `php artisan bagisto-api-platform:export-schema` writes all four to files for Postman or a code generator without a running server.

## Testing with cURL

The most reliable method for scripts and CI.

```bash
# REST — public read
curl -X GET "https://your-domain.com/api/shop/products?per_page=5" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx"

# REST — authenticated
curl -X GET "https://your-domain.com/api/shop/customer-addresses" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -H "Authorization: Bearer $ACCESS_TOKEN"

# GraphQL — same credentials, one endpoint
curl -X POST "https://your-domain.com/api/graphql" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d '{"query":"{ products(first: 2) { edges { node { _id sku name } } } }"}'
```

Three flags worth knowing: `-i` prints the response headers (where REST reports paging), `-w "\n%{http_code} %{time_total}s\n"` prints the status and duration, and piping to `python3 -m json.tool` pretty-prints the body.

**Capture a token in one step** and reuse it:

```bash
LOGIN=$(curl -s -X POST "https://your-domain.com/api/shop/customer/login" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d '{"email":"customer@example.com","password":"your-password"}')

ACCESS_TOKEN=$(echo "$LOGIN" | python3 -c "import sys,json; print(json.load(sys.stdin)['accessToken'])")
REFRESH_TOKEN=$(echo "$LOGIN" | python3 -c "import sys,json; print(json.load(sys.stdin)['refreshToken'])")
```

Capture **both**. The access token lasts 15 minutes, so a session longer than that needs the refresh token:

```bash
curl -s -X POST "https://your-domain.com/api/shop/customer/refresh" \
  -H "Content-Type: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  -d "{\"refresh_token\":\"$REFRESH_TOKEN\"}"
```

A refresh token works once, so overwrite both variables from every refresh. For the admin API the same pattern applies against `/api/admin/auth/login` and `/api/admin/auth/refresh`, with no storefront key.

## Postman and Insomnia

The quickest start is the ready-made Postman collections, published to the [Bagisto workspace](https://www.postman.com/bagisto-apis/bagistoapi) and shipped with the API package under `collections/` — one for the storefront, one for the admin, each covering REST and GraphQL, plus an environment holding your URL and keys. Import a collection and its environment, fill in the values, and every request is ready to send.

To build from the schema instead, import the OpenAPI spec — you get every endpoint, its parameters, and its body schema in one step:

1. Fetch the OpenAPI document by adding `/docs` to the surface you want — the storefront or the admin REST base — or generate the file with `bagisto-api-platform:export-schema`.
2. Import it — Postman: **Import → File/Link**; Insomnia: **Import From → URL**.
3. Create an environment with the values you will reuse:

```
url                   https://your-domain.com
storefrontKey         pk_storefront_xxxxxxxxxxxxx
customerAccessToken   <accessToken from login>
customerRefreshToken  <refreshToken from login>
```

4. Set the collection-level headers to `X-STOREFRONT-KEY: {{storefrontKey}}` and `Authorization: Bearer {{customerAccessToken}}` so every request inherits them.

The collections that ship with the package already use these variable names, and their login, registration and refresh requests fill the token variables in for you.

For GraphQL, point a POST request at `{{base_url}}/api/graphql` and use the client's GraphQL body mode — both Postman and Insomnia will pull the schema for autocomplete once the storefront key header is set.

## Browser DevTools

For a storefront or admin app you are building, the Network tab answers most questions faster than any client:

- **Filter by Fetch/XHR** and select the failing call.
- **Headers** — confirm `X-STOREFRONT-KEY` and `Authorization` actually left the browser. A missing header is the single most common cause of a `401`.
- **Response** — for GraphQL, look for `errors` even on a green `200` row.
- **Timing** — separates a slow server from a slow render.
- **Copy → Copy as cURL** reproduces the exact request in a terminal, which is the quickest way to hand a bug to someone else.

## Debugging Checklist

**`401` on every request**

Read the `error` code in the body — on GraphQL, `extensions.code`. It tells you which of several conditions you hit:

- `missing_key` — the `X-STOREFRONT-KEY` header never arrived. Check the spelling: hyphens, and `KEY` not `API`.
- `access_token_expired` — refresh and retry. A 15-minute access token expires mid-session more often than people expect.
- `unauthenticated` — no usable token, a revoked session, or a token issued on a different channel.
- `refresh_token_invalid` — the refresh token is spent. A client that refreshes from two places at once does this to itself.
- Admin routes take an admin Bearer **only**; sending a storefront key there changes nothing.

The full table is on [Authentication](/api/authentication#reading-a-401-or-403).

**`403`**

- `invalid_key` — the storefront key exists but is deactivated, expired, or blocked by its IP allowlist.
- `api_token_domain_mismatch` — an admin API token called from somewhere other than its bound domain.
- `access_token_required` — an API token called a session-only operation (logout, the session list, `PUT /api/admin/account`).
- Otherwise it is permissions: the admin's role lacks the ACL key the operation needs, or a customer touched another customer's record. Note that admin **reads** are gated too, so a `403` on a plain list is normal for a narrow role.

**`422`**

The request reached the endpoint and was rejected. Read the field errors; they name the exact input.

**`429`**

Rate limited. `retry_after` is in seconds and the window is a clock minute, so the wait is short. Remember a storefront key's count is per key **and** per client IP, and every session of one admin shares a bucket — see [Rate Limiting](/api/rate-limiting).

**GraphQL `Cannot query field …`**

The field does not exist on that type. Check the Docs panel in GraphiQL rather than guessing; validation happens before execution, so nothing ran.

**Empty or `null` fields with no error**

Usually the wrong identifier form. GraphQL nodes expose both `id` (an IRI string) and `_id` (numeric) — see [Identifiers](/api/graphql-api/identifiers).

**Slow whole-spec pages**

If `/api/shop`, `/api/admin`, or GraphQL introspection hangs, check `APP_DEBUG`. With it on, metadata is held in a per-request cache and the whole-spec pages rebuild every resource on each load, which can exceed the request limit. Individual endpoints are unaffected in either mode. Set `APP_DEBUG=false` and reload.

## Measuring Performance

```bash
# Single request timing
curl -o /dev/null -s -w "status %{http_code}  total %{time_total}s  ttfb %{time_starttransfer}s\n" \
  "https://your-domain.com/api/shop/products" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx"

# Sustained load — mind the rate limit before you run this
ab -n 100 -c 10 -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxx" \
  "https://your-domain.com/api/shop/products"
```

Two things to control for. Load-testing a rate-limited key measures the limiter, not the API — use a key with the highest limit (5,000 a minute) or stay under the cap. And run `php artisan bagisto-api-platform:optimize` first: on a store whose route and metadata caches were just cleared, the first requests pay a rebuild that is not representative.

## Writing Automated Tests

Whatever the framework, the assertions differ by transport:

```javascript
// REST — assert the status, then the body
const res = await fetch(`${BASE}/api/shop/products`, { headers });
expect(res.status).toBe(200);

// GraphQL — a 200 is not a pass
const res = await fetch(`${BASE}/api/graphql`, { method: 'POST', headers, body });
const json = await res.json();
expect(json.errors).toBeUndefined();
expect(json.data.products.edges.length).toBeGreaterThan(0);
```

Point tests at a store you can reset. Several endpoints write real records — registration, contact-us, newsletter, and cart creation all succeed with nothing but a storefront key — so a suite run against production leaves data behind.

Two things to build into an API test suite from the start. Give it a **token refresh**, because a suite that runs longer than 15 minutes on one access token will start failing halfway through for reasons that look like broken endpoints. And **assert on the `error` code** rather than the status alone, so a test that breaks tells you whether the credential expired or the permission was missing.

## Related Documentation

- [Status Codes](/api/errors) — every status and error-body shape
- [Authentication](/api/authentication) — which credential each surface needs
- [Rate Limiting](/api/rate-limiting) — limits, headers, and back-off
- [Integration Guides](/api/integrations) — client code for your language
