---
outline: false
examples:
  - id: list-bundle-options
    title: List Bundle Options Across the Catalog
    description: Page the store-wide bundle option table, ordered by ID, with the cursor of each row.
    query: |
      query ProductBundleOptions($first: Int, $after: String) {
        productBundleOptions(first: $first, after: $after) {
          totalCount
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            cursor
            node {
              id
              _id
              type
              isRequired
              sortOrder
              translation {
                label
              }
            }
          }
        }
      }
    variables: |
      {
        "first": 1
      }
    response: |
      {
        "data": {
          "productBundleOptions": {
            "totalCount": 4,
            "pageInfo": {
              "hasNextPage": true,
              "endCursor": "MA=="
            },
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "id": "/api/shop/product-bundle-options/1",
                  "_id": 1,
                  "type": "radio",
                  "isRequired": true,
                  "sortOrder": 0,
                  "translation": {
                    "label": "Bundle Option 1"
                  }
                }
              }
            ]
          }
        }
      }
    commonErrors:
      - error: Empty page
        cause: A first of 0 was sent, or after points past the last row
        solution: Send a first between 1 and 50, and stop paging when hasNextPage is false
  - id: list-one-products-bundle-options
    title: List the Bundle Options of One Product
    description: Read a single bundle product's option groups through the product's own bundleOptions field — the entry point the schema recommends.
    query: |
      query BundleProductOptions($id: ID!) {
        product(id: $id) {
          _id
          name
          sku
          type
          bundleOptions {
            totalCount
            edges {
              node {
                _id
                type
                isRequired
                sortOrder
                translation {
                  label
                }
              }
            }
          }
        }
      }
    variables: |
      {
        "id": "/api/shop/products/2517"
      }
    response: |
      {
        "data": {
          "product": {
            "_id": 2517,
            "name": "Arctic Frost Winter Accessories Bundle",
            "sku": "BP-001",
            "type": "bundle",
            "bundleOptions": {
              "totalCount": 2,
              "edges": [
                {
                  "node": {
                    "_id": 1,
                    "type": "radio",
                    "isRequired": true,
                    "sortOrder": 0,
                    "translation": {
                      "label": "Bundle Option 1"
                    }
                  }
                },
                {
                  "node": {
                    "_id": 3,
                    "type": "checkbox",
                    "isRequired": true,
                    "sortOrder": 2,
                    "translation": {
                      "label": "Bundle Option 2"
                    }
                  }
                }
              ]
            }
          }
        }
      }
    commonErrors:
      - error: Empty edges
        cause: The product is not a bundle-type product, so it owns no option groups
        solution: Check that type is bundle before rendering the option picker
---

# List Bundle Options

## About

The `productBundleOptions` query returns **every bundle option of every bundle product in the store**, ordered by ID. A bundle option is one of the choice groups a shopper resolves when buying a bundle-type product; each group holds a set of selectable products, reachable through [Bundle Option Products](/api/graphql-api/shop/queries/get-product-bundle-option-products).

The SDL says plainly what to reach for first: *read one product's options through its `bundleOptions` field instead*. A product detail page wants the options of one product, and [Get Product](/api/graphql-api/shop/queries/get-product) returns them in the same round trip as the name, price and images. This root collection exists for the cases a product query cannot serve — reconciling an option table, auditing the catalog, or seeding a local cache of every option in the store.

Both read the same rows and the same `ProductBundleOption` type, so a selection set written for one works on the other.

## Authentication

This query is public. Send the storefront key on the request; no `Authorization` header is needed:

```
X-STOREFRONT-KEY: <storefrontKey>
```

Confirmed from the package source: the resource declares no `security` expression, and the package's own tests exercise it with the storefront key alone. See [Authentication](/api/graphql-api/authentication).

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `first` | `Int` | ❌ No | Take the first N rows, after `after` when it is given. Default `10`, capped at `50`. A `first` of `0` returns an empty page. |
| `after` | `String` | ❌ No | Start after this cursor — normally the previous page's `endCursor`. |
| `last` | `Int` | ❌ No | Take the last N rows when `before` is absent, or the N rows before `before`. Default `10`, capped at `50`. |
| `before` | `String` | ❌ No | End before this cursor. |

There is no argument that filters by product. To scope the list to one product, query the product and select `bundleOptions`, as the second example does.

## Possible Returns

`ProductBundleOptionCursorConnection` declares only the three connection fields; the rows sit behind `edges { node { … } }`.

| Field | Type | Description |
|-------|------|-------------|
| `edges` | `[ProductBundleOptionEdge]` | Option edges for the current page. |
| `edges.cursor` | `String!` | Cursor for this row, used as `after` on the next request. |
| `edges.node` | `ProductBundleOption` | A single bundle option — fields below. |
| `pageInfo` | `ProductBundleOptionPageInfo!` | Pagination metadata. |
| `pageInfo.hasNextPage` | `Boolean!` | Whether more rows follow this page. |
| `pageInfo.hasPreviousPage` | `Boolean!` | Whether rows precede this page. |
| `pageInfo.startCursor` | `String` | Cursor of the first row on the page. |
| `pageInfo.endCursor` | `String` | Cursor of the last row on the page. |
| `totalCount` | `Int!` | Total bundle options in the store, not on the page. |

### `ProductBundleOption` Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier — `/api/shop/product-bundle-options/1`. |
| `_id` | `Int!` | Numeric option ID. This is the key [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart) expects in its `bundleOptions` JSON. |
| `type` | `String!` | How the group is rendered and how many items it accepts — `select`, `radio`, `checkbox` or `multiselect`. |
| `isRequired` | `Boolean!` | Whether the shopper must resolve this group. The resource casts it, so it is a real boolean on every database engine. |
| `sortOrder` | `Int!` | Position of the group on the product page. |
| `product` | `Product` | The bundle product that owns the group. |
| `bundleOptionProducts` | `ProductBundleOptionProductCursorConnection` | The selectable products in the group. |
| `translation` | `ProductBundleOptionTranslation` | The group's label for the current locale, falling back to the store's fallback locale and then to the first stored row. Select `label` on it — `ProductBundleOption` itself declares no `label` field for reading. |
| `translations` | `ProductBundleOptionTranslationCursorConnection` | Every stored label, one row per locale. |

The nested `bundleOptionProducts` field always answers with the **first page** of that option's products — the provider fixes the page at one, so `after` on the nested field does not advance it. Page past the first page with [List Bundle Option Products](/api/graphql-api/shop/queries/get-product-bundle-option-products) instead.

## Related Resources

- [Get a Bundle Option](/api/graphql-api/shop/queries/get-product-bundle-option) — one group by ID or IRI
- [List Bundle Option Products](/api/graphql-api/shop/queries/get-product-bundle-option-products) — the selectable items inside the groups
- [Get Product](/api/graphql-api/shop/queries/get-product) — the recommended entry point for one product's options
- [Cursor Pagination](/api/graphql-api/pagination) — the connection shape and the page-size limits
- [Identifiers](/api/graphql-api/identifiers) — when to send `id` and when to send `_id`
