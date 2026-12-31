---
outline: false
examples:
  - id: list-grouped-products
    title: List Grouped-Product Members Across the Catalog
    description: Page the store-wide table of grouped-product links, ordered by ID, with the cursor of each row.
    query: |
      query ProductGroupedProducts($first: Int, $after: String) {
        productGroupedProducts(first: $first, after: $after) {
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
              sortOrder
            }
          }
        }
      }
    variables: |
      {
        "first": 2
      }
    response: |
      {
        "data": {
          "productGroupedProducts": {
            "totalCount": 3,
            "pageInfo": {
              "hasNextPage": true,
              "endCursor": "MQ=="
            },
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "id": "/api/shop/product-grouped-products/1",
                  "_id": 1,
                  "qty": 1,
                  "sortOrder": 0
                }
              },
              {
                "cursor": "MQ==",
                "node": {
                  "id": "/api/shop/product-grouped-products/2",
                  "_id": 2,
                  "qty": 1,
                  "sortOrder": 1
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
  - id: list-one-products-members
    title: List the Members of One Grouped Product
    description: Read a single grouped product's child products through the product's own groupedProducts field — the entry point the schema recommends.
    query: |
      query GroupedProductMembers($id: ID!) {
        product(id: $id) {
          _id
          name
          sku
          type
          formattedMinimumPrice
          formattedMaximumPrice
          groupedProducts {
            totalCount
            edges {
              node {
                _id
                qty
                sortOrder
                associatedProduct {
                  _id
                  name
                  sku
                  price
                  formattedPrice
                  specialPrice
                  formattedSpecialPrice
                }
              }
            }
          }
        }
      }
    variables: |
      {
        "id": "/api/shop/products/2516"
      }
    response: |
      {
        "data": {
          "product": {
            "_id": 2516,
            "name": "Arctic Frost Winter Accessories",
            "sku": "GP-001",
            "type": "grouped",
            "formattedMinimumPrice": "$14.00",
            "formattedMaximumPrice": "$21.00",
            "groupedProducts": {
              "totalCount": 3,
              "edges": [
                {
                  "node": {
                    "_id": 1,
                    "qty": 1,
                    "sortOrder": 0,
                    "associatedProduct": {
                      "_id": 2512,
                      "name": "Arctic Cozy Knit Unisex Beanie",
                      "sku": "SP-001",
                      "price": 14,
                      "formattedPrice": "$14.00",
                      "specialPrice": null,
                      "formattedSpecialPrice": null
                    }
                  }
                },
                {
                  "node": {
                    "_id": 2,
                    "qty": 1,
                    "sortOrder": 1,
                    "associatedProduct": {
                      "_id": 2514,
                      "name": "Arctic Touchscreen Winter Gloves",
                      "sku": "SP-003",
                      "price": 21,
                      "formattedPrice": "$21.00",
                      "specialPrice": 17,
                      "formattedSpecialPrice": "$17.00"
                    }
                  }
                },
                {
                  "node": {
                    "_id": 3,
                    "qty": 1,
                    "sortOrder": 2,
                    "associatedProduct": {
                      "_id": 2515,
                      "name": "Arctic Warmth Wool Blend Socks",
                      "sku": "SP-004",
                      "price": 21,
                      "formattedPrice": "$21.00",
                      "specialPrice": null,
                      "formattedSpecialPrice": null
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
        cause: The product is not a grouped-type product, so it links no children
        solution: Check that type is grouped before rendering the member table
---

# List Grouped-Product Members

## About

The `productGroupedProducts` query returns **every grouped-product link in the store**, ordered by ID. Each row joins one child product to one grouped-type parent and carries the default quantity and the position the child takes on the parent's page.

The SDL names the better route: *read one product's links through its `groupedProducts` field instead*, which returns the first page of that product. A grouped product page wants the members of one parent, and [Get Product](/api/graphql-api/shop/queries/get-product) returns them with the parent's name and price range in a single request. This root collection is for the work a product query cannot do — reconciling the member table, auditing the catalog, or paging a parent's members past the first page.

Both read the same rows and the same `ProductGroupedProduct` type, so a selection set written for one works on the other.

### Two Products in Every Row

A grouped row references two products and it matters which is which:

- `product` is the **parent** — the grouped-type product the shopper is looking at.
- `associatedProduct` is the **child** — the simple product being offered inside it, and the one that carries the name, SKU, price and images you render.

A row carries no saleable detail of its own beyond `qty` and `sortOrder`.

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

There is no argument that filters by parent or by child. To scope the list to one parent, query the product and select `groupedProducts`, as the second example does.

## Possible Returns

`ProductGroupedProductCursorConnection` declares only the three connection fields; the rows sit behind `edges { node { … } }`.

| Field | Type | Description |
|-------|------|-------------|
| `edges` | `[ProductGroupedProductEdge]` | Member edges for the current page. |
| `edges.cursor` | `String!` | Cursor for this row, used as `after` on the next request. |
| `edges.node` | `ProductGroupedProduct` | A single grouped-product link — fields below. |
| `pageInfo` | `ProductGroupedProductPageInfo!` | Pagination metadata. |
| `pageInfo.hasNextPage` | `Boolean!` | Whether more rows follow this page. |
| `pageInfo.hasPreviousPage` | `Boolean!` | Whether rows precede this page. |
| `pageInfo.startCursor` | `String` | Cursor of the first row on the page. |
| `pageInfo.endCursor` | `String` | Cursor of the last row on the page. |
| `totalCount` | `Int!` | Total grouped-product links in the store, not on the page. |

### `ProductGroupedProduct` Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier — `/api/shop/product-grouped-products/1`. |
| `_id` | `Int!` | Numeric row ID. |
| `qty` | `Int!` | Default quantity of the child offered on the parent's page. The shopper may change it before adding to the cart. |
| `sortOrder` | `Int!` | Position of the child among the parent's members. |
| `product` | `Product` | The grouped-type parent that owns the row. |
| `associatedProduct` | `Product` | The child product being offered — read `name`, `sku`, `price`, `formattedPrice` and `images` from it. |

The row is a link, not a product: it has no name, no SKU and no price. Select those on `associatedProduct`.

## Related Resources

- [Get a Grouped-Product Member](/api/graphql-api/shop/queries/get-product-grouped-product) — one row by ID or IRI
- [Get Product](/api/graphql-api/shop/queries/get-product) — the recommended entry point for one parent's members
- [List Products](/api/graphql-api/shop/queries/get-products) — filter the catalog down to grouped-type products
- [Cursor Pagination](/api/graphql-api/pagination) — the connection shape and the page-size limits
- [Identifiers](/api/graphql-api/identifiers) — when to send `id` and when to send `_id`
