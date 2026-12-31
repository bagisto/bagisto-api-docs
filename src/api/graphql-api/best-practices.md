# Best Practices and Testing

How to make a Bagisto GraphQL integration fast, safe and testable: what to select, how to handle
credentials now that customer tokens are short-lived, how to read an error, and how to test the
whole thing before it ships.

Every sample here runs as written against the current schema. If one does not, the schema moved —
check it in the [playground](/api/graphql-api/playground).

## Performance Optimization

### 1. Query Optimization

#### Only Request Needed Fields

Every selected field costs complexity, and a query over `max_query_complexity` (400) or
`max_query_depth` (20) is rejected before it runs.

**❌ Bad - a list page that pulls detail-page data for every row:**
```graphql
query GetHeavyProducts {
  products(first: 50) {
    edges {
      node {
        id
        _id
        name
        sku
        price
        description
        shortDescription
        metaTitle
        metaDescription
        createdAt
        updatedAt
        images(first: 10) {
          edges {
            node {
              path
              altText
              type
            }
          }
        }
        reviews(first: 20) {
          edges {
            node {
              title
              rating
            }
          }
        }
      }
    }
  }
}
```

**✅ Good - the fields the list actually renders:**
```graphql
query GetProducts {
  products(first: 50) {
    edges {
      node {
        _id
        name
        price
        baseImageUrl
      }
    }
  }
}
```

#### Use Pagination

```graphql
query GetProductsPage($after: String) {
  products(first: 20, after: $after) {
    pageInfo {
      hasNextPage
      endCursor
    }
    edges {
      node {
        _id
        name
        price
      }
    }
  }
}
```

**Why:**
- Reduces payload size
- Improves response time
- Decreases memory usage
- Better for mobile devices

Each collection has its own page-size maximum — 50 on most of them. A larger `first` is silently
reduced to it rather than refused, so read `pageInfo.hasNextPage` instead of assuming the page was
complete. See [Pagination](/api/graphql-api/pagination).

#### Use Aliases for Multiple Queries

`products` sorts with `sortKey` and `reverse`, and filters with a JSON string in `filter`. There is
no `sort` or `filters` argument.

```graphql
query GetHomepageProducts {
  newProducts: products(
    channel: "default"
    first: 10
    sortKey: "CREATED_AT"
    reverse: true
  ) {
    edges {
      node {
        _id
        name
        price
      }
    }
  }

  featuredProducts: products(
    channel: "default"
    first: 10
    filter: "{\"featured\":1}"
  ) {
    edges {
      node {
        _id
        name
        price
      }
    }
  }
}
```

### 2. Caching Strategies

#### Client-Side Caching with Apollo

```javascript
import { ApolloClient, InMemoryCache, HttpLink } from '@apollo/client';

const cache = new InMemoryCache({
  typePolicies: {
    Query: {
      fields: {
        products: {
          merge(existing, incoming) {
            return incoming;
          }
        }
      }
    }
  }
});

const client = new ApolloClient({
  link: new HttpLink({
    uri: 'https://your-domain.com/api/graphql',
    headers: { 'X-STOREFRONT-KEY': 'pk_storefront_xxxxxxxxxxxxx' },
  }),
  cache,
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
      errorPolicy: 'all',
    },
    query: {
      fetchPolicy: 'network-only',
      errorPolicy: 'all',
    },
  }
});
```

#### Cache Key Configuration

```javascript
const cache = new InMemoryCache({
  typePolicies: {
    Product: {
      keyFields: ['id', 'channel'] // Cache per channel
    },
    Customer: {
      keyFields: ['id']
    }
  }
});
```

#### Server-Side Caching

```php
use Illuminate\Support\Facades\Cache;

Cache::remember('products:channel:default', 3600, function () {
    return app(BagistoService::class)->getProducts('default');
});
```

Cache public catalog reads only. A response fetched with a customer access token is specific to that
customer, and caching it across requests leaks one shopper's cart, orders or addresses to another.

### 3. Connection Pooling

**Node.js/JavaScript:**
```javascript
const https = require('https');

const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 50 });

const client = new ApolloClient({
  link: new HttpLink({
    uri: 'https://your-domain.com/api/graphql',
    headers: { 'X-STOREFRONT-KEY': 'pk_storefront_xxxxxxxxxxxxx' },
    fetchOptions: { agent: httpsAgent }
  }),
  cache: new InMemoryCache()
});
```

### 4. Batch Requests

Instead of multiple individual requests:

`product` takes an IRI or a numeric ID in `id`, so three lookups fit in one document under aliases:

```graphql
# ❌ Bad - one request per product
query GetProduct {
  product(id: "1") { _id name }
}

# ✅ Good - one request, three aliases
query GetProducts {
  product1: product(id: "1") { _id name }
  product2: product(id: "2") { _id name }
  product3: product(id: "3") { _id name }
}
```

A product that is disabled, out of channel or not visible individually is not found, so expect
`null` for some aliases rather than an error for the whole document.

## Security Best Practices

### 1. Authentication and Authorization

#### Check a Token Before Trusting It

`verifyCustomerSession` reads the access token from the `Authorization` header — the input takes no
token field — and tells you whether it is still live and which session it belongs to:

```graphql
mutation VerifyCustomerSession {
  verifyCustomerSession(input: {}) {
    customerSession {
      isValid
      sessionId
      sessionExpiresAt
      message
    }
  }
}
```

Use it to validate a token you were handed; do not call it before every request. An expired token is
already reported by the operation itself, with `access_token_expired` in `extensions.code`.

#### Use HTTPS Only

```javascript
// ✓ Correct
const API_URL = 'https://your-domain.com/api/graphql';

// ✗ Never use HTTP
const API_URL = 'http://your-domain.com/api/graphql';
```

#### Stay Inside the Rate Limit

Storefront requests are counted per key **and** per client IP, 100 per minute by default. Over the
limit the server answers `429` with `error: rate_limit_exceeded` and a `Retry-After` header, so a
client-side limiter keeps you from spending the budget on requests that will be refused anyway.

```javascript
class RateLimiter {
  constructor(maxRequests = 100, windowMs = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.requests = [];
  }

  allow() {
    const now = Date.now();
    this.requests = this.requests.filter(
      time => now - time < this.windowMs
    );

    if (this.requests.length >= this.maxRequests) {
      return false;
    }

    this.requests.push(now);
    return true;
  }
}

const limiter = new RateLimiter(100, 60000);

async function makeRequest(query, variables = {}) {
  if (!limiter.allow()) {
    throw new Error('Rate limit exceeded');
  }

  return fetch('https://your-domain.com/api/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-STOREFRONT-KEY': STOREFRONT_KEY,
    },
    body: JSON.stringify({ query, variables }),
  });
}
```

### 2. Input Validation

Always validate input before sending:

```javascript
function validateEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

function validatePassword(password) {
  return password.length >= 8 && /[A-Z]/.test(password);
}

async function register(email, password) {
  if (!validateEmail(email)) {
    throw new Error('Invalid email format');
  }
  
  if (!validatePassword(password)) {
    throw new Error('Password must be at least 8 chars with uppercase');
  }

  // Proceed with mutation
}
```

### 3. Handle the Token Pair Correctly

A customer sign-in returns **two** credentials, not one:

| Credential | Lifetime | Rules |
|---|---|---|
| `accessToken` | 15 minutes by default | Sent as `Authorization: Bearer`, tied to the channel it was issued on |
| `refreshToken` | 30 days by default | **Single use.** Each refresh returns a new one. Presenting one twice revokes the whole session. |

There is no long-lived token to store. A client that keeps the `token` field from a sign-in and
reuses it for days is holding an access token that expired within the hour.

**❌ Never:**
```javascript
// ✗ Don't treat the access token as long-lived
localStorage.setItem('token', data.customerSession.token);

// ✗ Don't log either token
console.log(accessToken, refreshToken);

// ✗ Don't expose a token in a URL
window.location = `https://example.com?token=${accessToken}`;
```

**✅ Do:**
```javascript
// ✓ Keep the refresh token out of JavaScript's reach (server-set, httpOnly)
res.cookie('refresh_token', refreshToken, {
  httpOnly: true,
  secure: true,
  sameSite: 'Strict',
  maxAge: 30 * 24 * 60 * 60 * 1000,
});

// ✓ Keep the access token in memory for its fifteen minutes, and refresh before it expires
let accessToken = null;
let accessTokenExpiresAt = null;
```

#### Refresh Single-Flight

Because a refresh token is single use, two concurrent refreshes present the same token twice and the
server revokes the session — signing the shopper out. Funnel every refresh through one promise:

```javascript
let refreshInFlight = null;

async function getAccessToken() {
  if (accessToken && Date.now() < accessTokenExpiresAt - 30_000) {
    return accessToken;
  }

  refreshInFlight ??= refreshSession().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

async function refreshSession() {
  const mutation = `
    mutation RefreshCustomerSession($refreshToken: String!) {
      refreshCustomerSession(input: { refreshToken: $refreshToken }) {
        customerSession {
          accessToken
          expiresIn
          refreshToken
          refreshTokenExpiresAt
        }
      }
    }
  `;

  const response = await fetch('https://your-domain.com/api/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-STOREFRONT-KEY': STOREFRONT_KEY,
    },
    credentials: 'include',
    body: JSON.stringify({ query: mutation, variables: { refreshToken: readRefreshToken() } }),
  });

  const { data, errors } = await response.json();

  if (errors) {
    storeRefreshToken(null);
    throw new Error(errors[0].extensions?.code ?? errors[0].message);
  }

  const session = data.refreshCustomerSession.customerSession;

  accessToken = session.accessToken;
  accessTokenExpiresAt = Date.now() + session.expiresIn * 1000;
  storeRefreshToken(session.refreshToken);

  return accessToken;
}
```

`refreshCustomerSession` needs the storefront key only, no bearer token. On
`refresh_token_invalid`, discard both tokens and sign the shopper in again — retrying makes it
worse.

### 4. Error Handling (Don't Expose Sensitive Data)

**❌ Bad:**
```javascript
catch (error) {
  console.error('Database error:', error); // Could expose DB details
  return { error: error.message }; // Expose internals to client
}
```

**✅ Good:**
```javascript
catch (error) {
  console.error('Error:', error); // Log internally
  return { error: 'An error occurred' }; // Generic message to client
}
```

## Error Handling

### Branch on `extensions.code`

Every authentication and rate-limit error carries a machine-readable code in `extensions.code`;
`message` is translated and is for people, not for `switch`.

```javascript
async function handleGraphQLResponse(response) {
  const result = await response.json();

  if (result.errors) {
    for (const error of result.errors) {
      switch (error.extensions?.code) {
        case 'access_token_expired':
          await getAccessToken();
          break;
        case 'refresh_token_invalid':
        case 'unauthenticated':
          signOut();
          break;
        case 'account_inactive':
        case 'account_unverified':
        case 'invalid_credentials':
          showSignInProblem(error.message);
          break;
        case 'rate_limit_exceeded':
        case 'RATE_LIMITED':
          await backOff(error.extensions.retryAfter);
          break;
        case 'missing_key':
        case 'invalid_key':
        case 'UNAUTHENTICATED':
          console.error('Storefront key rejected:', error.message);
          break;
        default:
          console.error(error.message);
      }
    }

    throw new Error(result.errors[0].message);
  }

  if (!response.ok) {
    throw new Error(`HTTP Error: ${response.status}`);
  }

  return result.data;
}
```

Check `errors` before `response.ok`: most GraphQL failures answer `200`, while authentication and
rate-limit failures carry their HTTP status as well as the `errors` array. See
[Status Codes](/api/errors) for the full code list.

### Retry Logic with Exponential Backoff

```javascript
async function fetchWithRetry(query, variables = {}, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch('https://your-domain.com/api/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-STOREFRONT-KEY': STOREFRONT_KEY,
        },
        body: JSON.stringify({ query, variables })
      });

      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('Retry-After') ?? 0);
        const delay = retryAfter > 0 ? retryAfter * 1000 : Math.pow(2, i) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      
      const delay = Math.pow(2, i) * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}
```

Retry queries freely. Retry a mutation only when you know it is safe to repeat — `placeOrderCart`,
`addItemCart` and `applyCouponCart` all change state, and a retry after a response that was lost in
transit can apply the change twice.

## Testing

### Unit Tests with Jest

```javascript
// products.test.js
import { ApolloClient, InMemoryCache, gql } from '@apollo/client';
import { SchemaLink } from '@apollo/client/link/schema';

describe('Product Queries', () => {
  let client;

  beforeEach(() => {
    client = new ApolloClient({
      link: new SchemaLink({ schema }),
      cache: new InMemoryCache()
    });
  });

  test('should fetch products', async () => {
    const query = gql`
      query GetProducts {
        products(channel: "default", first: 10) {
          edges {
            node {
              _id
              name
              price
            }
          }
        }
      }
    `;

    const result = await client.query({ query });

    expect(result.data).toBeDefined();
    expect(result.data.products.edges.length).toBeLessThanOrEqual(10);
    expect(result.data.products.edges[0].node).toHaveProperty('_id');
    expect(result.data.products.edges[0].node).toHaveProperty('name');
    expect(result.data.products.edges[0].node).toHaveProperty('price');
  });

  test('should reject invalid credentials', async () => {
    const mutation = gql`
      mutation CreateCustomerSession {
        createCustomerSession(input: {
          email: "invalid@example.com"
          password: "wrongpassword"
        }) {
          customerSession {
            accessToken
            success
            message
          }
        }
      }
    `;

    await expect(client.mutate({ mutation })).rejects.toThrow();
  });
});
```

Assert `length` with `toBeLessThanOrEqual`, not `toHaveLength`: a store with fewer than ten visible
products returns a shorter page, and a page size over the collection's maximum is silently reduced.

### Integration Testing with Postman

Create a Postman collection with tests:

```javascript
// Test script
pm.test('Response status is 200', function () {
    pm.response.to.have.status(200);
});

pm.test('Response has no errors', function () {
    var jsonData = pm.response.json();
    pm.expect(jsonData.errors).to.be.undefined;
});

pm.test('Products are returned', function () {
    var jsonData = pm.response.json();
    pm.expect(jsonData.data.products.edges.length).to.be.above(0);
});
```

### E2E Testing with Cypress

```javascript
// cypress/integration/checkout.spec.js
describe('Checkout Flow', () => {
  it('should complete checkout', () => {
    cy.visit('/shop');
    
    cy.contains('Add to Cart').first().click();
    cy.get('[data-cy=cart-count]').should('contain', '1');
    
    cy.visit('/cart');
    cy.get('[data-cy=checkout-btn]').click();
    
    cy.get('[data-cy=email-input]').type('test@example.com');
    cy.get('[data-cy=address-input]').type('123 Main St');
    cy.get('[data-cy=submit-btn]').click();
    
    cy.url().should('include', '/order-confirmation');
  });
});
```

### Load Testing with Artillery

```yaml
# load-test.yml
config:
  target: 'https://your-domain.com'
  defaults:
    headers:
      Content-Type: 'application/json'
      X-STOREFRONT-KEY: 'pk_storefront_xxxxxxxxxxxxx'
  phases:
    - duration: 60
      arrivalRate: 10
      name: 'Warm up'
    - duration: 120
      arrivalRate: 50
      name: 'Ramp up load'
    - duration: 60
      arrivalRate: 100
      name: 'Spike'

scenarios:
  - name: 'Get Products'
    flow:
      - post:
          url: '/api/graphql'
          json:
            query: 'query GetProducts { products(first: 20) { edges { node { _id name } } } }'
          capture:
            json: '$.data.products.edges[0].node._id'
            as: 'productId'

  - name: 'Add to Cart'
    flow:
      - post:
          url: '/api/graphql'
          json:
            query: 'mutation CreateCart { createCart(input: {}) { cart { cartToken } } }'
          capture:
            json: '$.data.createCart.cart.cartToken'
            as: 'cartToken'
      - post:
          url: '/api/graphql'
          headers:
            Authorization: 'Bearer {{ cartToken }}'
          json:
            query: 'mutation AddItemCart($productId: Int!) { addItemCart(input: { productId: $productId, quantity: 1 }) { cart { itemsCount grandTotal } } }'
            variables:
              productId: '{{ productId }}'
```

The cart scenario creates a guest cart first: `addItemCart` acts on the cart the bearer token
identifies, so without a `cartToken` or a customer access token there is no cart to add to.

## Debugging

### Enable Query Debugging

```javascript
const client = new ApolloClient({
  link: ApolloLink.from([
    new ApolloLink((operation, forward) => {
      console.log('GraphQL Query:', operation.operationName);
      console.log('Variables:', operation.variables);
      
      return forward(operation).map(response => {
        console.log('Response:', response);
        return response;
      });
    }),
    new HttpLink({
      uri: 'https://your-domain.com/api/graphql',
      headers: { 'X-STOREFRONT-KEY': 'pk_storefront_xxxxxxxxxxxxx' },
    })
  ]),
  cache: new InMemoryCache()
});
```

Log the operation name and variables, never the headers — the storefront key and the bearer token
both travel there.

### Monitor Network Traffic

The browser's DevTools Network tab shows the whole document in the request body, which is usually
enough. A proxy such as Charles or mitmproxy helps when the client is a mobile app.

### Run the Query in the Playground

The quickest way to tell a client bug from a schema mismatch is to paste the same document into the
[playground](/api/graphql-api/playground), which validates it against the live schema and shows the
field descriptions beside it.

### Logging Middleware

```php
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class LogGraphQLRequests
{
    /**
     * Log every GraphQL document this application sends to Bagisto.
     */
    public function handle(Request $request, Closure $next)
    {
        if ($request->path() === 'api/graphql') {
            Log::info('GraphQL query', [
                'body' => $request->getContent(),
                'user' => auth()->id(),
            ]);
        }

        return $next($request);
    }
}
```

## Performance Monitoring

### Monitor Query Performance

```javascript
async function measureQuery(query, variables = {}) {
  const startTime = performance.now();

  const response = await fetch('https://your-domain.com/api/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-STOREFRONT-KEY': STOREFRONT_KEY,
    },
    body: JSON.stringify({ query, variables })
  });

  const endTime = performance.now();
  const duration = endTime - startTime;
  
  console.log(`Query completed in ${duration}ms`);
  
  return response.json();
}
```

### Use APM Tools

- **New Relic** - Application Performance Monitoring
- **Datadog** - Infrastructure monitoring
- **Sentry** - Error tracking
- **GraphQL Apollo Studio** - GraphQL-specific monitoring

## Keep Your Client in Step With the Schema

The schema is generated from the API package's resource definitions, so it changes when the package
is upgraded. Two habits catch a break before your users do:

**Read the schema from the server, not from a copy.** Introspection is enabled, and an
introspection-only document needs no storefront key, so it works in CI without a secret:

```bash
curl -X POST https://your-domain.com/api/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ __schema { queryType { name } } }"}'
```

**Pin the schema and diff it in CI.** Commit the SDL you generate against, and fail the build when a
field or argument your client selects disappears. Every field and argument carries its own
description in the schema, so the diff usually tells you what replaced it.

When the API package is upgraded, read its `UPGRADE.md` alongside the schema diff: a rename shows up
in both, but a change in meaning — a field that answers under a different key, a route that keeps its
path and changes what it does, a limit that is now enforced where it used to be ignored — shows up
only in the upgrade notes.

---

**Key takeaways:**

- Select only the fields you render, and stay under complexity 400 and depth 20.
- Treat `accessToken` as short-lived, keep `refreshToken` single-use, and refresh single-flight.
- Branch on `extensions.code`, not on the message text.
- Check `errors` before `response.ok` — GraphQL answers `200` for most failures.
- Back off on `429` using `Retry-After`, and never blind-retry a mutation.
- Test against the live schema, and diff it in CI.

**Related documentation:**

- [Introduction](/api/graphql-api/introduction) — endpoints, headers and limits
- [Authentication](/api/graphql-api/authentication) — tokens and sessions in full
- [Pagination](/api/graphql-api/pagination) — cursors, page size and connection shapes
- [Shop API](/api/graphql-api/shop-api)
- [Admin API](/api/graphql-api/admin-api)
- [Integration Guides](/api/graphql-api/integrations)
