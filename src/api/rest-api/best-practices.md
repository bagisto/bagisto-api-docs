# REST API Best Practices

This page collects the habits that separate a client which survives production from one that works
only on a developer's machine: how to hold credentials, how to fail, how to page, how to stay inside
the rate limit, and what to cache.

Every snippet here runs against the current API. Where a practice depends on a specific endpoint or
response field, that endpoint and field are named so you can check them against
[the introduction](/api/rest-api/introduction) and the per-endpoint pages.

## Credentials

The Shop API has three kinds of credential, and a client that confuses them will chase the wrong bug
for an afternoon:

| Credential | Header | Identifies | Lifetime |
|------------|--------|------------|----------|
| Storefront key | `X-STOREFRONT-KEY` | The application | Until rotated or deactivated |
| Customer access token | `Authorization: Bearer` | The signed-in shopper | 15 minutes by default |
| Guest cart token | `Authorization: Bearer` | One guest cart | While the cart lives |

### 1. Keep the Storefront Key Out of Untrusted Clients

The storefront key is an application credential, not a secret per user — but it still carries a rate
limit and can be deactivated, so treat it as configuration:

```javascript
// ✅ GOOD: injected at build or read from the server environment
const STOREFRONT_KEY = process.env.STOREFRONT_KEY;

// ❌ BAD: a key in a URL ends up in logs, proxies and browser history
const url = `https://your-domain.com/api/shop/products?key=${STOREFRONT_KEY}`;
```

The key is only ever read from the `X-STOREFRONT-KEY` header; there is no query-parameter form.

Give each client its own key — one for the web storefront, one per mobile app, one per integration —
so a single key's limit or rotation cannot take everything down at once:

```bash
php artisan bagisto-api:generate-key --name="iOS App" --rate-limit=200
php artisan bagisto-api:key:manage rotate --key="iOS App"
```

### 2. Refresh the Access Token Instead of Re-Logging In

`POST /api/shop/customer/login` returns a short-lived `accessToken` and a longer-lived
`refreshToken`. Exchange the refresh token at `POST /api/shop/customer/refresh` before the access
token expires — each refresh token works **once** and returns a new pair, so always store both halves
of the answer:

```javascript
class ShopClient {
  constructor(baseUrl, storefrontKey) {
    this.baseUrl = baseUrl;
    this.storefrontKey = storefrontKey;
    this.accessToken = null;
    this.refreshToken = null;
    this.expiresAt = 0;
  }

  async login(email, password) {
    const data = await this.request('/customer/login', {
      method: 'POST',
      body: { email, password, device_name: 'Web', client_type: 'web' },
    });
    this.store(data);
    return data.customer;
  }

  store({ accessToken, refreshToken, expiresIn }) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    this.expiresAt = Date.now() + expiresIn * 1000;
  }

  async ensureFreshToken() {
    if (!this.refreshToken || Date.now() < this.expiresAt - 60_000) return;

    this.store(await this.request('/customer/refresh', {
      method: 'POST',
      body: { refresh_token: this.refreshToken },
      anonymous: true,
    }));
  }

  async request(path, { method = 'GET', body, anonymous = false } = {}) {
    if (!anonymous && this.accessToken) await this.ensureFreshToken();

    const headers = {
      'Accept': 'application/json',
      'X-STOREFRONT-KEY': this.storefrontKey,
    };
    if (body) headers['Content-Type'] = 'application/json';
    if (!anonymous && this.accessToken) headers['Authorization'] = `Bearer ${this.accessToken}`;

    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) throw await ApiError.from(response);

    return response.json();
  }
}
```

Three details worth copying from that:

- **Refresh one minute early.** Reacting only to a `401` costs every in-flight request a retry.
- **The refresh call sends no bearer.** It needs the storefront key and the refresh token, nothing
  else — hence `anonymous: true`.
- **Use `accessToken`.** The login answer also carries `token` (the same JWT, kept as an alias for
  one release) and `apiToken` (a device push token, not a credential).

If a refresh answers `401 refresh_token_invalid`, the session is over — clear both tokens and send the
shopper back to sign-in. A `429 too_many_refresh_requests` means too many refreshes in one session
within a minute: back off, do not loop.

### 3. Store Tokens Where the Platform Expects

- **Native apps:** Keychain (iOS) or Keystore / EncryptedSharedPreferences (Android).
- **Server-rendered web:** an HTTP-only cookie set by your own server, with the API call made
  server-side. The browser then never holds the token.
- **Single-page apps:** memory, with the refresh token in a same-site HTTP-only cookie if your server
  can set one. `localStorage` survives a reload but is readable by any script on the page.

Never log a token, and never send one to an error reporter — scrub `Authorization` headers before
they leave the client.

### 4. Hand the Guest Cart Over at Sign-In

A guest cart is addressed by the `cartToken` from `POST /api/shop/cart`, sent as the bearer. When the
shopper signs in, pass that token to the login call so the carts merge in one step:

```javascript
async function loginKeepingCart(client, email, password) {
  const guestCartToken = sessionStorage.getItem('cartToken');

  const data = await client.request('/customer/login', {
    method: 'POST',
    body: { email, password, guest_cart_token: guestCartToken ?? undefined },
    anonymous: true,
  });

  client.store(data);
  sessionStorage.removeItem('cartToken');

  return data;
}
```

If the shopper was already signed in when the cart was built, merge afterwards with
`POST /api/shop/cart/merge`, which requires `guest_cart_token`; a bare `cart_id` is not accepted.

## Error Handling

### 1. Branch on the Status, Read `detail`

The HTTP status is the contract; the body explains. A `4xx` body carries the reason in `detail`,
falling back to `message`, and auth failures add a stable `error` code such as `missing_key`,
`invalid_key`, `access_token_expired` or `rate_limit_exceeded`. Branch on the status and the `error`
code — never on the message text, which is localized.

```javascript
class ApiError extends Error {
  constructor(status, body) {
    super(body?.detail || body?.message || `HTTP ${status}`);
    this.status = status;
    this.code = body?.error ?? null;
    this.retryAfter = body?.retry_after ?? null;
  }

  static async from(response) {
    const body = await response.json().catch(() => null);
    return new ApiError(response.status, body);
  }
}

async function handle(error) {
  switch (error.status) {
    case 401:
      // missing_key / invalid credential — renew it, then retry once
      return renewCredential(error.code);
    case 403:
      // invalid_key, or a bearer that may not act on this resource
      return showNotAvailable();
    case 404:
      return showNotFound();
    case 409:
      // a checkout step out of order, or an empty cart
      return showMessage(error.message);
    case 422:
      return showValidationMessage(error.message);
    case 429:
      return backOff(error.retryAfter ?? 60);
    default:
      if (error.status >= 500) return retryWithBackoff();
      throw error;
  }
}
```

### 2. Distinguish a Key Problem from a Shopper Problem

The two failures look alike in a log and have nothing to do with each other:

| Answer | Meaning | Fix |
|--------|---------|-----|
| `401` `missing_key` | No `X-STOREFRONT-KEY` was sent | Configuration — the client is not sending the header |
| `403` `invalid_key` | The key is unknown, inactive or blocked by IP | Operations — rotate or reactivate the key |
| `401` `access_token_expired` | The customer's access token aged out | Refresh it |
| `401` `unauthenticated` | No customer token where one is required | Sign the shopper in |
| `401` `invalid_credentials` | Wrong email or password | Show a sign-in error |
| `403` `account_inactive` / `account_unverified` | The account cannot sign in yet | Prompt to verify, or point at support |

A failed sign-in is an HTTP error now, not a `201` with `success: false`. Code that inspects a success
flag on a `2xx` answer will treat a rejected login as a success.

### 3. Retry Only What Is Safe to Retry

Retry `5xx` and network failures with exponential backoff and jitter. Retry `429` only after
`Retry-After`. Never blind-retry a `POST` that creates something — placing an order twice is worse
than failing once. `POST /api/shop/cart/payments/confirm` is explicitly repeatable: once an order
exists for the cart, every call returns that same order and no second one is placed.

## Pagination and Data Loading

### 1. Page, and Read the Headers

Collections are plain JSON arrays; the totals arrive as response headers. There is no
`hydra:member` envelope and no `hydra:view` to follow.

```javascript
// ✅ GOOD: one page at a time, driven by the headers
async function loadProducts(client, page = 1, perPage = 20) {
  const response = await fetch(
    `${client.baseUrl}/products?page=${page}&per_page=${perPage}`,
    { headers: { 'Accept': 'application/json', 'X-STOREFRONT-KEY': client.storefrontKey } }
  );

  return {
    items: await response.json(),
    total: Number(response.headers.get('X-Total-Count')),
    page: Number(response.headers.get('X-Page')),
    totalPages: Number(response.headers.get('X-Total-Pages')),
  };
}

// ❌ AVOID: asking for everything and hoping
async function loadAllProducts(client) {
  const response = await fetch(`${client.baseUrl}/products?per_page=100000`);
  // per_page is clamped server-side — this returns one page, not the catalog
}
```

`per_page` is clamped to each resource's own maximum, so an oversized value does not fail — it
quietly gives you a normal page. Products cap at 50; countries accept up to 300 precisely so the full
list fits in one call.

### 2. Reading the Headers from a Browser

`X-Total-Count` and its siblings are custom headers, so cross-origin JavaScript can only see them
when your CORS configuration exposes them. If `response.headers.get('X-Total-Count')` is `null` in the
browser but present in `curl`, add the four headers to `Access-Control-Expose-Headers` at the server
or proxy — nothing in the client can work around it.

### 3. Load More, Rather Than Reload

```javascript
class Pager {
  constructor(client, path, perPage = 20) {
    this.client = client;
    this.path = path;
    this.perPage = perPage;
    this.page = 1;
    this.items = [];
    this.total = null;
  }

  get hasMore() {
    return this.total === null || this.items.length < this.total;
  }

  async loadMore() {
    if (!this.hasMore) return this.items;

    const response = await fetch(
      `${this.client.baseUrl}${this.path}?page=${this.page}&per_page=${this.perPage}`,
      { headers: { 'Accept': 'application/json', 'X-STOREFRONT-KEY': this.client.storefrontKey } }
    );

    this.items = [...this.items, ...(await response.json())];
    this.total = Number(response.headers.get('X-Total-Count'));
    this.page++;

    return this.items;
  }
}
```

## Request Optimization

### 1. Prefer the Endpoint That Already Has the Answer

The most effective optimization is not making the second call at all:

- `GET /api/shop/products/{id}` embeds images, variants, bundle and customizable options, and the
  related, up-sell and cross-sell products. Do not follow up with the sub-resource endpoints for data
  it already returned.
- `GET /api/shop/categories/attributes` returns a category's filterable attributes **with** their
  options and the price range, which is a whole filter sidebar in one request.
- `GET /api/shop/store-config` returns every storefront switch at once — guest checkout, minimum
  order, review rules, wishlist and compare — so a client does not need a call per feature flag.
- `GET /api/shop/cart` recollects the totals on every read, and every cart write returns the full
  cart. Use the answer you already have instead of re-reading the cart after each change.

### 2. Debounce Search

`GET /api/shop/products?query=` runs a real search. Debounce it, and cancel the previous request:

```javascript
function debounce(fn, wait) {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), wait);
  };
}

let inFlight;

const search = debounce(async (term) => {
  inFlight?.abort();
  inFlight = new AbortController();

  const response = await fetch(
    `${BASE_URL}/products?query=${encodeURIComponent(term)}&per_page=10`,
    { headers, signal: inFlight.signal }
  );

  render(await response.json());
}, 300);

input.addEventListener('input', (event) => search(event.target.value));
```

### 3. Cache What Rarely Changes

Countries, states, locales, currencies, channels and the store configuration change about as often as
the store is reconfigured. Cache them for the life of the session, or longer. Never cache the cart,
the profile, or anything scoped to a bearer token.

```javascript
const CACHEABLE = new Set([
  '/countries',
  '/country-states',
  '/locales',
  '/currencies',
  '/channels',
  '/store-config',
]);

class ApiCache {
  constructor(ttl = 60 * 60 * 1000) {
    this.entries = new Map();
    this.ttl = ttl;
  }

  async fetch(client, path) {
    if (!CACHEABLE.has(path)) return client.request(path);

    const hit = this.entries.get(path);
    if (hit && Date.now() - hit.at < this.ttl) return hit.value;

    const value = await client.request(path);
    this.entries.set(path, { value, at: Date.now() });

    return value;
  }
}
```

Key the cache by channel and locale as well as path if your client switches either at runtime — the
same URL returns different content under a different `X-Channel` or `X-Locale`.

## Rate Limiting

Each storefront key allows 100 requests per minute by default, counted per client IP. Every
successful response tells you where you stand, so a well-behaved client never has to be told off:

```javascript
class ThrottledClient {
  constructor(client) {
    this.client = client;
    this.resumeAt = 0;
  }

  async request(path, options) {
    const wait = this.resumeAt - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));

    const response = await fetch(`${this.client.baseUrl}${path}`, options);

    if (response.status === 429) {
      const retryAfter = Number(response.headers.get('Retry-After')) || 60;
      this.resumeAt = Date.now() + retryAfter * 1000;

      return this.request(path, options);
    }

    if (Number(response.headers.get('X-RateLimit-Remaining')) === 0) {
      const resetIn = Number(response.headers.get('X-RateLimit-Reset'));
      this.resumeAt = Date.now() + resetIn * 1000;
    }

    return response.json();
  }
}
```

- `X-RateLimit-Reset` is the **seconds left in the current window**, not a Unix timestamp, so add it
  to the current time rather than treating it as one. `Retry-After`, on the `429`, is also seconds.
  A key with no limit reports `-1` for both `X-RateLimit-Limit` and `X-RateLimit-Remaining`.
- Raise a key's own limit with `--rate-limit=` at creation rather than spreading traffic over several
  keys.
- Sign-in has its own limit — five failed attempts per email and address in 60 seconds by default,
  answered with `429 too_many_login_attempts`. Do not retry a failed login automatically.

## Validating Before You Send

Server-side validation is the authority; client-side validation is there to save a round trip and show
the error next to the field. Mirror the rules the endpoint documents rather than inventing them —
registration, for example, requires `firstName`, `lastName`, `email`, `password` and
`confirmPassword`, and rejects a `confirmPassword` that does not match.

```javascript
function validateRegistration(data) {
  const errors = {};

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Enter a valid email address';
  }

  if (!data.firstName) errors.firstName = 'First name is required';
  if (!data.lastName) errors.lastName = 'Last name is required';

  if (data.password !== data.confirmPassword) {
    errors.confirmPassword = 'The passwords do not match';
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}
```

A `422` still has to be handled: the server checks things the client cannot, such as whether the email
is already registered on this channel.

## Confirming a Payment

Bagisto does not send outbound webhooks, and there is no signature header to verify. A redirect-based
gateway is confirmed by asking the API, not by waiting to be told:

1. `POST /api/shop/cart/payments/initiate` starts the payment and returns what the gateway needs.
2. The shopper completes the payment at the gateway and returns to your `successUrl` or `failureUrl`.
3. `POST /api/shop/cart/payments/confirm` with the `reference` returns the order, with
   `paymentStatus: "success"` once it exists, or `paymentStatus: "pending"` while it does not.

Poll step 3 until it reports success — a PayPal Standard order, for instance, stays `pending` until
PayPal's IPN records the payment. The call is repeatable by design: once an order exists for the cart,
every call returns it and no second order is placed. Nothing the client reports is trusted; the
server verifies with the gateway itself.

## Logging and Monitoring

Log one structured line per API call, with enough context to find it again and nothing that should
not be written down:

```javascript
function logRequest({ method, path, status, durationMs, requestId, error }) {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    level: status >= 500 ? 'ERROR' : status >= 400 ? 'WARN' : 'INFO',
    method,
    path,
    status,
    durationMs,
    requestId,
    error,
  }));
}
```

- **Never log** the `Authorization` header, the storefront key, a cart token, a password or a payment
  reference.
- **Do log** the `error` code from a `4xx` body — `invalid_key` and `access_token_expired` need very
  different responses from whoever is on call.
- Watch the `429` rate and `X-RateLimit-Remaining` over time; they tell you a key needs a higher limit
  long before shoppers notice.

## Summary

| Practice | Why |
|----------|-----|
| One storefront key per client | A rotation or a limit affects one client, not all of them |
| Refresh a minute early | Avoids a `401` retry on every in-flight request |
| Keep both tokens from every refresh | Refresh tokens are single use |
| Branch on status and `error` code | Messages are localized; codes are stable |
| Page with `per_page`, read `X-Total-Count` | Oversized page sizes are clamped, not honoured |
| Cache store data, never cart or profile | Reference data is stable; shopper data is not |
| Respect `Retry-After` and `X-RateLimit-Remaining` | Keeps a client inside its budget |
| Confirm payments by polling, not by webhook | The API sends none |
| Scrub credentials from logs | A logged token is a leaked token |

## Related Resources

- [REST API Introduction](/api/rest-api/introduction) — base URLs, headers, pagination and IRIs
- [Shop Resources](/api/rest-api/shop-resources) — every storefront catalog resource in one reference
- [Integration Guides](/api/rest-api/integrations) — the same client in seven languages
- [Status Codes](/api/errors) — the full status and error-code table
- [Cart & Checkout](/api/rest-api/shop/cart/) — cart, coupons, addresses and order placement
- [Customer Management](/api/rest-api/shop/customers/) — registration, profiles and addresses
