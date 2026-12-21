---
outline: false
examples:
  - id: list-bundle-option-products
    title: List Bundle Option Products Across the Catalog
    description: Page the store-wide table of selectable bundle items, ordered by ID, with the cursor of each row.
    query: |
      query ProductBundleOptionProducts($first: Int, $after: String) {
        productBundleOptionProducts(first: $first, after: $after) {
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
              qty
              isDefault
              isUserDefined
              sortOrder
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
          "productBundleOptionProducts": {
            "totalCount": 4,
            "pageInfo": {
              "hasNextPage": true,
              "endCursor": "MA=="
            },
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "id": "/api/shop/product-bundle-option-products/1",
                  "_id": 1,
                  "qty": 1,
                  "isDefault": true,
                  "isUserDefined": true,
                  "sortOrder": 0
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
  - id: list-one-options-products
    title: List the Items of One Bundle Option
    description: Read one option group's selectable items through the group's own bundleOptionProducts field — the entry point the schema recommends.
    query: |
      query BundleOptionItems($id: ID!) {
        productBundleOption(id: $id) {
          _id
          type
          isRequired
          bundleOptionProducts {
            totalCount
            edges {
              node {
                _id
                qty
                isDefault
                isUserDefined
                sortOrder
                product {
                  _id
                  name
                  sku
                  price
                  formattedPrice
                }
              }
            }
          }
        }
      }
    variables: |
      {
        "id": "/api/shop/product-bundle-options/1"
      }
    response: |
      {
        "data": {
          "productBundleOption": {
            "_id": 1,
            "type": "radio",
            "isRequired": true,
            "bundleOptionProducts": {
              "totalCount": 1,
              "edges": [
                {
                  "node": {
                    "_id": 1,
                    "qty": 1,
                    "isDefault": true,
                    "isUserDefined": true,
                    "sortOrder": 0,
                    "product": {
                      "_id": 2512,
                      "name": "Arctic Cozy Knit Unisex Beanie",
                      "sku": "SP-001",
                      "price": 14,
                      "formattedPrice": "$14.00"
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
        cause: The option group holds no selectable products
        solution: An option with no items cannot be resolved by a shopper — skip it when rendering
---

# List Bundle Option Products

## About

The `productBundleOptionProducts` query returns **every product of every bundle option in the store**, ordered by ID. Each row links one simple product into one option group and carries the quantity, the default flag and the position that decide how the item is offered on a bundle product page.

The SDL is explicit about the better route: *read one option's products through its `bundleOptionProducts` field instead*. That field returns the first page of that option, which is what a product page needs. Use this root collection when no single option bounds the work — reconciling the item table, auditing the catalog, or paging a group **past its first page**, which the nested field cannot do.

Both read the same rows and the same `ProductBundleOptionProduct` type, so a selection set written for one works on the other.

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

There is no argument that filters by option or by product. To scope the list to one group, query the option and select `bundleOptionProducts`, as the second example does.

## Possible Returns

`ProductBundleOptionProductCursorConnection` declares only the three connection fields; the rows sit behind `edges { node { … } }`.

| Field | Type | Description |
|-------|------|-------------|
| `edges` | `[ProductBundleOptionProductEdge]` | Item edges for the current page. |
| `edges.cursor` | `String!` | Cursor for this row, used as `after` on the next request. |
| `edges.node` | `ProductBundleOptionProduct` | A single bundle item — fields below. |
| `pageInfo` | `ProductBundleOptionProductPageInfo!` | Pagination metadata. |
| `pageInfo.hasNextPage` | `Boolean!` | Whether more rows follow this page. |
| `pageInfo.hasPreviousPage` | `Boolean!` | Whether rows precede this page. |
| `pageInfo.startCursor` | `String` | Cursor of the first row on the page. |
| `pageInfo.endCursor` | `String` | Cursor of the last row on the page. |
| `totalCount` | `Int!` | Total bundle items in the store, not on the page. |

### `ProductBundleOptionProduct` Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier — `/api/shop/product-bundle-option-products/1`. |
| `_id` | `Int!` | Numeric row ID. This is the key [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart) expects inside its `bundleOptions` JSON. |
| `qty` | `Int!` | Quantity of the product this row contributes to the bundle. |
| `isDefault` | `Boolean!` | Whether the item is preselected when the option group is first rendered. Cast by the resource, so it is a real boolean on every database engine. |
| `isUserDefined` | `Boolean!` | Whether the shopper may change `qty` for this item. Also cast to a real boolean. |
| `sortOrder` | `Int!` | Position of the item inside its group. |
| `bundleOption` | `ProductBundleOption` | The option group the item belongs to. |
| `product` | `Product` | The product being offered — read `name`, `sku`, `price` and `images` from it. |

The row itself carries no name or price: the row describes the *link*, and the saleable detail lives on `product`. A bundle item is always a simple product, so the usual simple-product fields are all available through it.

## Related Resources

- [Get a Single Bundle Option Product](/api/graphql-api/shop/queries/get-product-bundle-option-product) — one item by ID or IRI
- [Get a Bundle Option](/api/graphql-api/shop/queries/get-product-bundle-option) — the group an item belongs to
- [List Bundle Options](/api/graphql-api/shop/queries/get-product-bundle-options) — every group in the store
- [Get Product](/api/graphql-api/shop/queries/get-product) — the whole bundle product in one request
- [Cursor Pagination](/api/graphql-api/pagination) — the connection shape and the page-size limits
