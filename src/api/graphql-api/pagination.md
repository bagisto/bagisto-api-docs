# Cursor Pagination

Most collections in the Bagisto GraphQL API are Relay connections: they take `first`, `after`, `last`
and `before`, and answer with `edges`, `pageInfo` and `totalCount`. This page covers how to page
forward and back, the page-size limits the server enforces, and the fields that look like
collections but are not connections at all.

Read this before any endpoint page — the operation references assume you already know the connection
shape.

## How the Cursors Work

A cursor marks a **position in the ordered result**, not a row. Paging with cursors rather than page
numbers gives you:

- **One shape across the schema** — the same four arguments and the same response fields, from
  `products` to `adminOrders`.
- **Forward and, on the storefront, backward paging** from the same query, with `pageInfo` telling
  you when to stop.
- **A natural fit for infinite scroll**, because the next request only needs the last cursor you
  received.

Because a cursor is a position, rows added or removed *before* the page you are on shift the
boundary, so a row can be repeated or skipped between requests. Order the collection by something
stable — the default is the primary key — and treat `totalCount` as a snapshot rather than a
guarantee.

## Pagination Arguments

| Argument | Type | Purpose |
|---|---|---|
| `first` | `Int` | Take the first N rows, after `after` when it is given |
| `after` | `String` | Start after this cursor — normally the previous page's `endCursor` |
| `last` | `Int` | Take the last N rows, or the N rows before `before` when it is given |
| `before` | `String` | End before this cursor — normally the first page's `startCursor` |

### Page Size Limits

`first` is a GraphQL argument. The REST API pages with `per_page` instead, and its maximums are set
per route — see [Coming From Page Numbers](#coming-from-page-numbers).

- `first` defaults to **10** on most root collections and **30** on a few larger ones, including
  `products`, `compareItems` and `gdprRequests`.
- Each root collection carries its **own** maximum. Most are **50**, which is the default maximum in
  `config/api-platform.php`; `countries` is **300**, so every country fits in one request. The
  field's own description in the playground states its default and its cap.
- A value above the maximum is **silently reduced**, never refused. The request succeeds and returns
  the capped number of rows, so always read `pageInfo.hasNextPage` rather than assuming you received
  everything you asked for.

  > **Changed in v3.0.0-beta1.** The cap was already declared before this release, but several
  > hand-written collection providers ignored it, so `first: 200` really returned 200 rows. They now
  > honour it. If your client asked for a large page and read the whole answer in one go, it is now
  > receiving a page and has to follow `endCursor`.

- **Relation fields on a product are not capped.** `product { reviews(first: 5000) }` returns 5000
  rows. Keep those selections small yourself — nothing on the server will.
- On the storefront, `first: 0` returns an empty page, which is the cheapest way to read `totalCount`
  alone. On the admin grids, a `first` of 0 or less falls back to the collection's default page size
  instead, so do not use it there to count rows.
- A few forward-only collections — `customerReturns`, `customerOrderShipmentItems`, `euWithdrawals`
  and the admin RMA lists — accept `first` and `after` only, and ignore `last` and `before`.

### `first`

```graphql
query GetProducts {
  products(first: 10) {
    edges {
      node {
        _id
        name
      }
    }
  }
}
```

### `after`

```graphql
query GetProductsPage {
  products(first: 10, after: "OQ==") {
    edges {
      node {
        _id
        name
      }
    }
  }
}
```

### `last`

```graphql
query GetLastProducts {
  products(last: 10) {
    edges {
      node {
        _id
        name
      }
    }
  }
}
```

### `before`

```graphql
query GetPreviousProducts {
  products(last: 10, before: "OQ==") {
    edges {
      node {
        _id
        name
      }
    }
  }
}
```

### `totalCount`

`totalCount` is the size of the whole collection, not of the page. There is no `totalItems` field.

```graphql
query CountProducts {
  products(first: 10) {
    totalCount
    edges {
      node {
        _id
        name
      }
    }
  }
}
```

## Response Structure

```json
{
  "data": {
    "products": {
      "edges": [
        {
          "node": {
            "_id": 1,
            "name": "Product Name"
          },
          "cursor": "MA=="
        }
      ],
      "pageInfo": {
        "hasNextPage": true,
        "hasPreviousPage": false,
        "startCursor": "MA==",
        "endCursor": "OQ=="
      },
      "totalCount": 150
    }
  }
}
```

| Field | Type | Description |
|---|---|---|
| `edges` | Array | The rows of this page, each with its cursor |
| `node` | Object | The row itself |
| `cursor` | String | Cursor for this row |
| `pageInfo` | Object | Pagination metadata |
| `hasNextPage` | Boolean | Whether rows exist after this page |
| `hasPreviousPage` | Boolean | Whether rows exist before this page |
| `startCursor` | String | Cursor of the first row on this page |
| `endCursor` | String | Cursor of the last row on this page |
| `totalCount` | Integer | Rows in the whole collection |

## Paging Patterns

### Page Forward

Load the first page:

```graphql
query GetProducts {
  products(first: 20) {
    edges {
      node {
        _id
        name
      }
      cursor
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

Then pass the `endCursor` you received as `after`:

```graphql
query GetProductsPage {
  products(first: 20, after: "MTk=") {
    edges {
      node {
        _id
        name
      }
      cursor
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

### Page Backward

Backward paging works on the storefront schema. **On most admin collections it does not.** They
declare all four Relay arguments, as every connection does, but the providers behind the admin grids
read only `first` and `after` — `last` and `before` are accepted and silently ignored, so the query
answers with the first page instead of the last. Page admin lists forward, and reverse the sort with
`sort` and `order` when you need the other end.

```graphql
query GetPreviousProducts {
  products(last: 20, before: "MTk=") {
    edges {
      node {
        _id
        name
      }
      cursor
    }
    pageInfo {
      hasPreviousPage
      startCursor
    }
  }
}
```

### Infinite Scroll

```javascript
const API_URL = 'https://your-domain.com/api/graphql';
const STOREFRONT_KEY = 'pk_storefront_xxxxxxxxxxxxx';

const QUERY = `
  query GetProducts($first: Int!, $after: String) {
    products(first: $first, after: $after) {
      edges {
        node {
          _id
          name
          price
        }
        cursor
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

let hasMore = true;
let endCursor = null;
let isLoading = false;

async function loadMore() {
  if (isLoading || !hasMore) return;
  isLoading = true;

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-STOREFRONT-KEY': STOREFRONT_KEY,
      },
      body: JSON.stringify({ query: QUERY, variables: { first: 20, after: endCursor } }),
    });

    const { data, errors } = await response.json();
    if (errors) throw new Error(errors[0].message);

    const { edges, pageInfo } = data.products;
    edges.forEach(({ node }) => appendProductToUI(node));

    hasMore = pageInfo.hasNextPage;
    endCursor = pageInfo.endCursor;
  } finally {
    isLoading = false;
  }
}

window.addEventListener('scroll', () => {
  if (window.innerHeight + window.scrollY >= document.body.offsetHeight) {
    loadMore();
  }
});
```

### Filter, Search and Sort While Paging

Filters are per collection, so check the operation's reference page for the arguments it takes.
`products` searches with `query`, filters with a JSON string in `filter`, and sorts with `sortKey`
and `reverse`:

```graphql
query SearchProducts {
  products(
    first: 20
    query: "laptop"
    filter: "{\"price\":\"500,2000\"}"
    sortKey: "PRICE"
    reverse: false
  ) {
    edges {
      node {
        _id
        name
        price
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
    totalCount
  }
}
```

`sortKey` takes `TITLE` (or `NAME`), `CREATED_AT`, `UPDATED_AT`, `PRICE` or `ID`, ascending unless
`reverse` is `true`. `filter` accepts attribute keys such as `type`, `sku`, `category_id`, `price`
(as `"from,to"`), `price_from`, `price_to`, `color` and `name`.

Collections that sort by column — `customerAddresses`, `adminOrders`, `adminCustomers` and most
other admin lists — take `sort` (a column name, or `column-asc` / `column-desc`) and `order`
(`asc` or `desc`) instead:

```graphql
query GetAdminOrders {
  adminOrders(first: 20, sort: "created_at", order: "desc") {
    edges {
      node {
        _id
        incrementId
        status
        grandTotal
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

### Read the Total Without the Rows

```graphql
query CountProducts {
  products(first: 0) {
    totalCount
  }
}
```

## Nested Connections

A connection inside a node takes the same arguments, and counts towards the query depth limit of 20:

```graphql
query GetProductsWithReviews {
  products(first: 10) {
    edges {
      node {
        _id
        name
        reviews(first: 5) {
          edges {
            node {
              _id
              title
              rating
            }
          }
          pageInfo {
            hasNextPage
          }
        }
      }
    }
    pageInfo {
      hasNextPage
    }
  }
}
```

## Fields That Are Not Connections

Not every field that returns more than one value is a connection, and several fields that used to be
connections are now a single object. Selecting `edges` on one of these is a validation error.

**Single objects — select their fields directly:**

| Field | Returns |
|---|---|
| `cart` | `Cart` |
| `cartAddress` | `CartAddress` |
| `customerProfile` | `CustomerProfile` |
| `defaultChannel` | `DefaultChannel` |
| `page(id:)` and `page(urlKey:)` | `Page` |

**Plain lists — select through the list, with no `edges`, `pageInfo` or page-size arguments:**

`paymentMethods`, `shippingRates`, `customerSessions`, `returnReasons`, `returnCustomFields` and
`customerReturnMessages`.

```graphql
query GetPaymentMethods {
  paymentMethods {
    method
    title
    description
    isAllowed
  }
}
```

A field with no pagination arguments at all returns a fixed page: `productVideos`, for instance,
answers with a connection but takes no `first`, so it returns at most the first 10 rows.

## Best Practices

### Choose a Page Size the Server Will Honour

```graphql
# Good — a page size the server returns in full
query GetProducts {
  products(first: 20) {
    totalCount
  }
}

# Avoid — one row per request means one request per row
query GetOneProduct {
  products(first: 1) {
    totalCount
  }
}

# Avoid — reduced to the collection's maximum, so the answer silently differs from the request
query GetTooManyProducts {
  products(first: 1000) {
    totalCount
  }
}
```

### Always Check `hasNextPage`

```javascript
if (pageInfo.hasNextPage) {
  await loadPage(pageInfo.endCursor);
}
```

Never stop because a page came back shorter than `first` — the page size may have been reduced to the
collection's maximum.

### Store Cursors for Navigation

```javascript
const nextCursor = pageInfo.endCursor;
const prevCursor = pageInfo.startCursor;
```

### Handle Empty Results

```javascript
if (edges.length === 0) {
  displayEmptyState();
} else {
  renderItems(edges);
}
```

### Guard Against Overlapping Requests

```javascript
let isLoading = false;

async function loadMore() {
  if (isLoading) return;
  isLoading = true;

  try {
    await fetchNextPage();
  } finally {
    isLoading = false;
  }
}
```

## Performance

### Select Only the Fields You Use

Every selected field costs complexity, and a query over `max_query_complexity` (400) is rejected
before it runs.

```graphql
# Good — the fields the list actually renders
query GetProducts {
  products(first: 20) {
    edges {
      node {
        _id
        name
        price
      }
    }
  }
}

# Avoid — three nested connections per row on a list page
query GetHeavyProducts {
  products(first: 20) {
    edges {
      node {
        _id
        name
        price
        description
        images(first: 10) {
          edges {
            node {
              path
            }
          }
        }
        variants(first: 10) {
          edges {
            node {
              _id
            }
          }
        }
        reviews(first: 10) {
          edges {
            node {
              _id
            }
          }
        }
      }
    }
  }
}
```

### Cache by Cursor

```javascript
const cache = new Map();

async function getProducts(first, after) {
  const key = `products:${first}:${after || 'start'}`;

  if (cache.has(key)) {
    return cache.get(key);
  }

  const data = await fetchProducts(first, after);
  cache.set(key, data);
  return data;
}
```

Keep the cache short-lived: a cursor is a position, so a cached page can drift out of step with the
collection it came from.

## Error Handling

```javascript
async function getPagedProducts(after) {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-STOREFRONT-KEY': STOREFRONT_KEY,
      },
      body: JSON.stringify({ query: QUERY, variables: { first: 20, after } }),
    });

    if (response.status === 429) {
      const retryAfter = Number(response.headers.get('Retry-After') ?? 60);
      await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
      return getPagedProducts(after);
    }

    const { data, errors } = await response.json();

    if (errors) {
      console.error('GraphQL error:', errors[0].extensions?.code, errors[0].message);
      return null;
    }

    return data.products;
  } catch (error) {
    console.error('Network error:', error);
    return null;
  }
}
```

## Paginated Collections by Area

### Products

```graphql
query GetProducts {
  products(first: 20) {
    totalCount
  }
}
```

### Categories

```graphql
query GetCategories {
  categories(first: 20) {
    totalCount
  }
}
```

### Customer Orders

The signed-in customer's own orders. Needs a customer access token.

```graphql
query GetCustomerOrders {
  customerOrders(first: 20) {
    totalCount
  }
}
```

### Product Reviews

Only approved reviews are returned on the storefront, whatever `status` is set to.

```graphql
query GetProductReviews {
  productReviews(first: 20) {
    totalCount
  }
}
```

### Customers (Admin Schema)

On `/api/admin/graphql`, with an admin token.

```graphql
query GetAdminCustomers {
  adminCustomers(first: 20) {
    totalCount
  }
}
```

## Coming From Page Numbers

The REST API pages with `page` and `per_page`; GraphQL pages with cursors. No REST operation accepts
`first`, and no GraphQL field accepts `per_page`. The translation is mechanical for a feed, and needs
one extra request per page for a numbered pager:

| REST | GraphQL |
|---|---|
| `?page=1&per_page=20` | `products(first: 20)` |
| `?page=2&per_page=20` | `products(first: 20, after: <page 1's endCursor>)` |
| `meta.total` (admin) or `total` | `totalCount` |
| `meta.lastPage` | ceil(`totalCount` / page size) |

There is no `offset` or `limit` argument on either surface, and no way to jump straight to page 7
without holding page 6's `endCursor`. For a numbered pager, keep the cursor of each page you have
visited.

Two differences worth knowing if you work on both surfaces:

- **REST maximums are per route, and higher than the GraphQL cap on a few.** `GET /api/shop/pages`,
  `/page-translations`, `/sections` and `/theme-customizations` accept up to 100 rows a page, and
  `/countries` up to 300. `GET /api/shop/pages` reads `itemsPerPage` rather than `per_page`.
- **Every admin REST collection is wrapped in an envelope**, whatever the OpenAPI document shows:

  ```json
  {
    "data": [],
    "meta": {
      "currentPage": 1,
      "perPage": 10,
      "lastPage": 12,
      "total": 118,
      "from": 1,
      "to": 10
    }
  }
  ```

  GraphQL has no equivalent: the page metadata sits in `pageInfo` and `totalCount` instead.

## Troubleshooting

### A Cursor Is Ignored

**Symptom:** paging with `after` returns the first page again.

**Cause:** a cursor is a base64-encoded offset. A value that is not valid base64, or does not decode
to digits, is treated as absent rather than rejected, so the query starts from the beginning. Pass
`endCursor` back exactly as you received it, without re-encoding or URL-escaping it.

### Rows Repeat or Go Missing Between Pages

**Symptom:** the same row appears on two pages, or a row never appears.

**Cause:** rows were inserted or deleted before the page you are on while you were paging.

**Fix:** sort by a stable column, page as quickly as the UI allows, and de-duplicate by `_id` on the
client:

```graphql
query GetAdminOrders {
  adminOrders(first: 20, sort: "id", order: "asc") {
    edges {
      node {
        _id
      }
    }
  }
}
```

### A Page Returns Fewer Rows Than Requested

**Symptom:** `first: 200` returns 50 rows.

**Cause:** the page size was reduced to the collection's maximum — 50 on most collections. This is
not an error: check `pageInfo.hasNextPage` and keep paging. If the same query used to return all 200
rows, that is the v3.0.0-beta1 change described under
[Page Size Limits](#page-size-limits).

### Pagination Queries Are Slow

- Reduce the page size.
- Select fewer fields, and avoid nested connections on a list.
- Cache pages on the client.
- Ask the operator to index any column you sort by.

---

**Related Topics:**

- [Introduction](/api/graphql-api/introduction) — endpoints, headers and limits
- [Best Practices](/api/graphql-api/best-practices) — performance, security and testing
- [Authentication](/api/graphql-api/authentication) — tokens and sessions
- [Identifiers](/api/graphql-api/identifiers) — `id` versus `_id`
