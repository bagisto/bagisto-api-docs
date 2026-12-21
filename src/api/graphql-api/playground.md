# Interactive Playground Guide

Bagisto ships an in-browser GraphQL editor — schema autocomplete, inline docs, a credentials bar and
a run button. This page shows where to open it, how to give it a key and a token, and a starter set
of queries to paste in. It is the fastest way to shape a query before you write any client code.

## Two Playgrounds, One per Surface

The shop and admin schemas are served from different endpoints, so each has its own playground. A
query written in one will not run in the other.

| Playground | URL | Schema |
|---|---|---|
| Shop | `https://your-domain.com/api/graphiql` | Catalog, cart, checkout, customer account |
| Admin | `https://your-domain.com/api/admin/graphiql` | Orders, catalog management, customers, settings |

On the public demo the shop playground is at `https://api-demo.bagisto.com/api/graphiql`.

Opening the storefront **entrypoint** in a browser — a `GET` of `/api/graphql` that asks for HTML —
lands on the same shop playground. That is new in this release: the package now serves its own
editor, with the assets published under `/vendor/bagisto-api/`, in place of API Platform's GraphiQL.
The stock editor loaded its scripts from a CDN that the API's Content-Security-Policy blocks, so it
never got past *Loading…*; this one loads from the store itself and works.

## Exploring Costs Nothing, Running Needs a Key

Schema introspection is deliberately exempt from the storefront-key check, so the **Docs** panel,
autocomplete and type search all work the moment the page loads, with no credentials. Opening the
playground needs no key either.

Running an actual query is different — and a `GET` carrying a `query` is checked exactly like a
`POST`. Without `X-STOREFRONT-KEY` the response is:

```json
{
  "message": "X-STOREFRONT-KEY header is required for this operation",
  "error": "missing_key",
  "header_name": "X-STOREFRONT-KEY",
  "key_type": "shop"
}
```

So you can browse the whole schema before you have a key, but the first query you run needs one.

## Authenticating Inside the Playground

The bar above the editor manages credentials for you, and the state it shows tells you which
identity the next request will use.

- **Customer** — paste the `accessToken` returned by `createCustomerSession`. Everything
  customer-scoped (profile, orders, wishlist) then resolves. An access token lasts 15 minutes by
  default, so expect to paste a fresh one during a long session, or run `refreshCustomerSession` and
  paste the new access token.
- **Guest cart** — paste the `cartToken` returned by `createCart` to act as a guest shopper through
  cart and checkout.
- **Manual entry** — for any other Bearer value, including an admin access token or API token on the
  admin playground.

When both a customer token and a guest cart token are stored, **the customer token wins** — clear it
if you want to test the guest path. Tokens are encrypted before being stored in the browser under a
namespaced key, and **Clear** removes them.

The storefront key is injected automatically only when the store sets
`API_PLAYGROUND_AUTO_INJECT_STOREFRONT_KEY=true`, which is off by default; the key it injects is
`STOREFRONT_PLAYGROUND_KEY`. Leave auto-injection off on any publicly reachable environment — it
hands the key to every visitor. When it is off, add the key yourself in the **Headers** panel at the
bottom of the editor:

```json
{
  "X-STOREFRONT-KEY": "pk_storefront_xxxxxxxxxxxxx"
}
```

### Headers You Can Set

| Header | Purpose |
|---|---|
| `X-STOREFRONT-KEY` | Required on every shop operation |
| `Authorization` | `Bearer <token>` — a customer access token or a guest cart token |
| `X-Locale` | Return content in a specific locale, for example `fr` |
| `X-Channel` | Use a specific sales channel, for example `default` |
| `X-Currency` | Return pricing in a specific currency, for example `EUR` |

A locale or currency the channel does not offer is not an error — the API falls back to the
channel's default silently, so content in the wrong language means the value was never applied. A
channel code the store does not have **is** an error, and has been since this release: the request
is refused with `400` and `error: invalid_channel`, where it used to be ignored.

## Starter Queries

Paste any of these into the editor and run them.

### List Products

```graphql
query GetProducts {
  products(channel: "default", first: 10) {
    pageInfo {
      hasNextPage
      endCursor
    }
    edges {
      node {
        id
        _id
        name
        sku
        price
        description
      }
    }
  }
}
```

Collections are Relay connections, so results always come back through `edges { node { … } }`. Page
forward by passing the previous `endCursor` as `after`. On `products`, `first` is capped at 50 and a
larger value is reduced rather than refused.

### Search Products

Text search is the `query` argument — there is no `search` argument on `products`.

```graphql
query SearchProducts($q: String!) {
  products(query: $q, first: 20) {
    edges {
      node {
        _id
        name
        sku
        price
      }
    }
  }
}
```

**Variables:**
```json
{
  "q": "skirt"
}
```

### Fetch One Product

`product(id:)` takes an `ID`, so declare the variable `ID!` — an `Int!` variable is rejected before
the query runs. The same query also accepts `sku:` or `urlKey:` instead of `id:`.

```graphql
query GetProduct($id: ID!) {
  product(id: $id) {
    id
    _id
    name
    sku
    price
    status
    urlKey
    description
  }
}
```

**Variables:**
```json
{
  "id": "1"
}
```

A single product is returned only when the storefront would show it — assigned to the channel,
enabled and visible individually — so a query that comes back `null` is usually a visibility
setting, not a wrong id. An enabled variant of such a product can still be opened by id or SKU.

### Browse the Category Tree

```graphql
query GetCategories {
  treeCategories(parentId: 1) {
    id
    translation {
      name
      slug
    }
    children {
      edges {
        node {
          id
          translation {
            name
            slug
          }
        }
      }
    }
  }
}
```

The tree starts at the channel's root category, and disabled categories and categories outside that
root are not listed.

### Create a Guest Cart

```graphql
mutation CreateGuestCart {
  createCart(input: {}) {
    cart {
      _id
      cartToken
      isGuest
      itemsCount
      grandTotal
    }
  }
}
```

`cart` is the payload wrapper and `cartToken` is the token string — paste that string into the
playground's guest-cart slot to continue as that shopper. Run the same mutation **with** a customer
token in the auth bar and it returns that customer's active cart instead, with `isGuest` false and
`cartToken` null: the token is handed back only to a caller whose bearer already is that token, so a
customer never sees one.

### Sign a Customer In

```graphql
mutation LoginCustomer($email: String!, $password: String!) {
  createCustomerSession(input: { email: $email, password: $password }) {
    customerSession {
      accessToken
      expiresIn
      accessTokenExpiresAt
      refreshToken
      refreshTokenExpiresAt
      cartId
      success
      message
    }
  }
}
```

**Variables:**
```json
{
  "email": "customer@example.com",
  "password": "your-password"
}
```

The Bearer is `accessToken`. The payload also carries `token`, which repeats `accessToken` for one
release so that clients of the old flow keep working; read `accessToken`. Keep `refreshToken` for
`refreshCustomerSession` — it works once, so never fire two refreshes with the same one.

### Read the Customer Profile

Needs the customer token in the auth bar. The profile fields come back directly — there is no
`customer { … }` wrapper to select through.

```graphql
query GetProfile {
  customerProfile {
    _id
    firstName
    lastName
    email
    phone
    gender
    dateOfBirth
  }
}
```

`_id` is a `String` on this type, not an integer.

## Finding Everything Else

The starter set above is a fraction of the schema. Two ways to find the rest:

- **The Docs panel** in the playground — search a type or field name and follow the arguments and
  return types. It is always accurate, because it is generated from the running server.
- **[The Shop API reference](/api/graphql-api/shop-api)** — the same operations with request bodies,
  response payloads and error cases documented per endpoint. For an ordered call sequence
  (cart → checkout → order), follow the [Workflows](/api/workflows/shop/).

## Reading Errors

GraphQL answers with HTTP `200` even when the operation fails, so always inspect the top-level
`errors` array rather than the status code. The exception is authentication: a missing key or a
refused bearer is settled before the GraphQL layer runs, so it arrives as a plain JSON body with a
`4xx` status and an `error` code.

| Message | What it means |
|---|---|
| `Cannot query field "x" on type "Y"` | The field does not exist — check the Docs panel for the real name |
| `Unknown argument "x" on field "y"` | The argument does not exist on that field |
| `Variable "$x" of type "Int!" used in position expecting type "ID"` | The variable's declared type does not match the argument |
| `Field "x" of type "Y" must have a sub selection` | The field returns an object; select fields inside it |
| `X-STOREFRONT-KEY header is required for this operation` | Add the key in the Headers panel, or enable auto-injection |
| `Unauthenticated. Please login to perform this action` | The operation needs a customer or cart token in the auth bar |
| `The access token has expired. Refresh it to continue.` | The pasted access token is over 15 minutes old — refresh and paste the new one |
| Complexity or depth limit exceeded | The query is over `max_query_complexity` (400) or `max_query_depth` (20) — select fewer nested fields |

The first four are caught before the server executes anything, which is why a bad field name never
partially runs.

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Enter` / `Cmd+Enter` | Run the current operation |
| `Ctrl+Space` | Trigger autocomplete |
| `Shift+Ctrl+P` | Prettify the query |

## Writing Queries That Stay Fast

- **Select only what you render.** The point of GraphQL is that a screen fetches its own field set —
  asking for every field on every node gives away the advantage.
- **Always paginate.** Collections take `first` (or `last`); page with `after: <endCursor>` until
  `pageInfo.hasNextPage` is false. The maximum is per resource rather than global — 50 on products
  and reviews, higher on some short lists — and an over-large value is silently reduced, so a page
  that looks short may simply have been capped. See [Pagination](/api/pagination).
- **Use variables, not string interpolation.** They are validated against the schema and keep the
  query text stable for client-side caching.
- **Store `_id`, pass `id` back.** Nodes carry both — the numeric `_id` is what belongs in your
  database and in REST URLs. See [Identifiers](/api/graphql-api/identifiers).

## Related Documentation

- [Authentication](/api/graphql-api/authentication) — the credential model
- [Shop API Reference](/api/graphql-api/shop-api) — every shop operation
- [Integration Guides](/api/integrations) — client code once the query works
- [Identifiers (`id` vs `_id`)](/api/graphql-api/identifiers)
