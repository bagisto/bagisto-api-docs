---
outline: false
---

# Identifiers — `id`, `_id` and IRIs

Every GraphQL operation on this site identifies a record one of two ways, and the two are not
interchangeable. This page explains which is which, which one to store, which one to send back, and
what changed about both in this release. Every endpoint page assumes you have read it.

Most nodes expose both fields:

```graphql
query ProductIdentifiers {
  products(first: 1) {
    edges {
      node {
        id
        _id
        sku
      }
    }
  }
}
```

```json
{
  "data": {
    "products": {
      "edges": [
        {
          "node": {
            "id": "/api/shop/products/1",
            "_id": 1,
            "sku": "ws-blossom-skirt"
          }
        }
      ]
    }
  }
}
```

| Field | Type | Value | Use it for |
|---|---|---|---|
| `id` | `ID!` | An IRI string — `/api/shop/products/1` | Passing a record back into another GraphQL operation |
| `_id` | `Int` on most types | `1` | Storing the record key, building REST URLs, comparing records |

REST is simpler: `GET /api/shop/products/1` returns `"id": 1` — the **numeric** id, matching
GraphQL's `_id`. There is no IRI in a REST response body.

## Store `_id`, Send Back `id`

`_id` is stable and is the same number REST uses, so it is what belongs in your database, your URLs
and your cache keys. `id` is the API's own address for that record and is what mutations expect.

## Every Stored `id` Changed in This Release

The API now generates path segments in **kebab-case** where it used to generate snake_case
(`config/api-platform.php` moved from `UnderscorePathSegmentNameGenerator` to
`DashPathSegmentNameGenerator`). That segment is what builds both the GraphQL `id` and the JSON-LD
`@id`, so **every IRI a client stored before this release is now stale**:

| Resource | Segment before | Segment now |
|---|---|---|
| The admin account | `admin_profiles` | `accounts` |
| Admin order comments | `admin_order_comments` | `order-comments` |
| Storefront attribute translations | `attribute_translations` | `attribute-translations` |

So an `id` that used to read `…/admin_profiles/4` now reads `…/accounts/4`, and one that read
`…/attribute_translations/23` now reads `…/attribute-translations/23`.

An IRI is opaque: it is the server's address for a record, not a value a client composes. So a
stored IRI cannot be migrated by rewriting its underscores — **re-fetch the record and store the
`id` the API hands you now**. A client that persisted `_id` instead has nothing to do, which is the
reason for the rule above.

A resource that declares its own `uriTemplate` keeps whatever path it declares, so the rename does
not reach it. `GET /api/admin/menu` and `GET /api/admin/permissions` are the real REST paths of
those two resources, as `openapi-admin.json` shows.

## Passing an Identifier to an Operation

Both an IRI and a bare numeric id are accepted — the server reads the trailing segment either way:

```graphql
query { product(id: "/api/shop/products/1") { _id sku } }
query { product(id: "1")                    { _id sku } }
```

The same applies to mutation inputs:

```graphql
mutation { deleteWishlist(input: { id: "/api/shop/wishlists/155" }) { wishlist { _id } } }
mutation { deleteWishlist(input: { id: "154" })                     { wishlist { _id } } }
```

Prefer the **IRI**: it is the canonical form, it is what the API hands you, and passing back exactly
what you received keeps client code free of string surgery.

## The Resource Path Is Not Validated

Only the trailing id segment is read. Sending `category(id: "/api/shop/products/2")` returns
**category 2**, not an error — the `products` path is ignored:

```graphql
query { category(id: "/api/shop/products/2") { _id } }
```

Never build an IRI by hand from a different resource's path. A mistyped path silently resolves
against whichever resource you queried, so the mistake surfaces as wrong data rather than as an
error. Pass back the `id` you were given.

## Not Every Type Carries `_id`

Around two dozen types on each surface expose `id` without `_id`, so a query that selects it is
rejected outright:

```
Cannot query field "_id" on type "createAdminCartPayloadData". Did you mean "id"?
```

This affects two groups:

- **Mutation payload wrappers** — the `…PayloadData` type behind an action result such as a contact
  message, a logout, a password reset, an account verification or a draft-cart creation.
- **Synthetic read types** that are not database rows — booking slots, returnable items, GDPR data,
  URL-resolver items, themes, checkout messages, the dashboard and the reporting types among them.

On those, read the payload's own value field: a draft-cart result carries `cartId`, and a logout
result carries `success` and `message`. Introspect the type, or check the endpoint's page, rather
than assuming `_id` is available.

Where `_id` does exist it is an integer on almost every type. A few resources keyed by something
other than a row id type it as `String` — the customer profile, payment methods, shipping rates and
store config on the storefront, and the admin account, menu, permissions and configuration menu on
the admin surface — so do not assume the value is numeric before parsing it.

## When `id` Is Not an Address You Can Fetch

`id` is `ID!`, so it is always present and never null. What varies is whether the string is an
address you can actually fetch. A resource with no single-record route still gets a generated IRI,
and it points nowhere.

The admin account is the clearest case. `src/Admin/Models/AdminProfile.php` declares
`NotExposed(uriTemplate: '/accounts/{id}')` purely to fix the IRI template, and a separate `Get` at
`/account` for the operation a client actually calls:

```json
{
  "data": {
    "adminAccount": {
      "id": "/api/admin/accounts/4",
      "_id": "4",
      "name": "Example Admin"
    }
  }
}
```

A `GET` of that IRI is not a route and never was; the account is read with
`GET /api/admin/account`. Admin order comments behave the same way — they are exposed only as a
collection under `/orders/{order_id}/comments`, so the item IRI ending `…/order-comments/17`
resolves to nothing.

Some resources resolve against an unrelated route entirely. The admin order listing declares a
collection at `/orders` and an item operation at `/orders/export`, so an order's IRI is built from
the export path:

```json
{
  "node": {
    "id": "/api/admin/orders/export?id=384",
    "_id": 384,
    "incrementId": "383"
  }
}
```

`_id` is correct (`384`); `id` is not something to follow. Order details live on their own
operation, `adminOrderDetail(id: 384)` over GraphQL and `GET /api/admin/orders/384` over REST.

Because the IRI is generated whether or not a route exists, its presence proves nothing. Treat `id`
as a value to hand back to the API, never as a URL to fetch — that is what `_id` and the documented
REST path are for.

## The Relay `node` Query

Both schemas carry a `node` query, which the Relay specification defines: it takes an `id` — the IRI,
not the numeric `_id` — and returns the object that IRI addresses, for those types that implement the
`Node` interface.

It exists because the schema is Relay-shaped, not as a general way to read anything by id. Prefer the
typed query for the resource you want: `product(id: …)` and `adminOrderDetail(id: …)` state what they
return, carry their own arguments and are the operations these pages document. Reach for `node` only
when a client genuinely holds an opaque identifier and does not know the type behind it.

Two things are worth knowing before you build on it. The package treats `node` separately from the typed
root fields when it works out which fields an operation contributes to the schema, so it does not behave
as one more query of the kind these pages describe. And an IRI is generated whether or not a route exists
behind it, as the section above describes, so a `node` call built from a non-addressable `id` has nothing
to resolve.

## Common Mistakes

| Symptom | Cause | Fix |
|---|---|---|
| `Cannot query field "_id" on type "…PayloadData"` | Selected `_id` on an action result, which has no such field | Select the payload's own value field, such as `cartId` |
| A stored id looks like `/api/shop/products/1` | Persisted `id` instead of `_id` | Store `_id`; keep `id` only for the round trip |
| A stored id has underscores in its path | It was issued before this release | Re-fetch the record and store the `id` it returns now |
| A REST call 404s with an id taken from GraphQL | Built the URL from the IRI string | Use `_id` — `GET /api/shop/products/1` |
| A fetched IRI returns 404 | The resource has no single-record route, so its IRI is generated but unroutable | Use the operation the endpoint's page documents |
| The wrong record comes back from an item query | Hand-built IRI carrying another resource's path | Pass back the `id` the API returned |
