---
outline: false
examples:
  - id: get-grouped-product-member
    title: Get a Grouped-Product Member With Both Products
    description: Retrieve one grouped-product link by its IRI, with the grouped parent that owns it and the child product it offers.
    query: |
      query ProductGroupedProduct($id: ID!) {
        productGroupedProduct(id: $id) {
          id
          _id
          qty
          sortOrder
          product {
            _id
            name
            sku
            type
          }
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
    variables: |
      {
        "id": "/api/shop/product-grouped-products/1"
      }
    response: |
      {
        "data": {
          "productGroupedProduct": {
            "id": "/api/shop/product-grouped-products/1",
            "_id": 1,
            "qty": 1,
            "sortOrder": 0,
            "product": {
              "_id": 2516,
              "name": "Arctic Frost Winter Accessories",
              "sku": "GP-001",
              "type": "grouped"
            },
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
        }
      }
    commonErrors:
      - error: NOT_FOUND
        cause: No grouped-product link carries that ID
        solution: Take the ID from a product's groupedProducts connection rather than constructing it
  - id: get-grouped-product-member-media
    title: Get a Member With the Child Product's Thumbnail
    description: Retrieve one grouped-product link by its numeric ID and read the first image of the child product, for a member row that shows a thumbnail.
    query: |
      query GroupedMemberThumbnail($id: ID!) {
        productGroupedProduct(id: $id) {
          _id
          qty
          sortOrder
          associatedProduct {
            _id
            name
            sku
            price
            images(first: 1) {
              edges {
                node {
                  _id
                  publicPath
                  altText
                  position
                }
              }
            }
          }
        }
      }
    variables: |
      {
        "id": "2"
      }
    response: |
      {
        "data": {
          "productGroupedProduct": {
            "_id": 2,
            "qty": 1,
            "sortOrder": 1,
            "associatedProduct": {
              "_id": 2514,
              "name": "Arctic Touchscreen Winter Gloves",
              "sku": "SP-003",
              "price": 21,
              "images": {
                "edges": [
                  {
                    "node": {
                      "_id": 853,
                      "publicPath": "https://api-demo.bagisto.com/storage/product/2514/g8lR0Ity8HcpE20A4yAkX5wvLY5RlTC67NJKyyg6.webp",
                      "altText": "Blue running shoe, side view",
                      "position": 1
                    }
                  }
                ]
              }
            }
          }
        }
      }
    commonErrors:
      - error: Empty images
        cause: The child product has no gallery images
        solution: Fall back to the parent grouped product's own images
---

# Get a Grouped-Product Member

## About

The `productGroupedProduct` query returns **one grouped-product link** — the row that joins a child product into a grouped-type parent. The row carries the default quantity and the child's position; everything saleable is read through the two product references it holds.

Use this query when you already hold a row ID: re-reading one member after the shopper changed its quantity, or fetching a single member's thumbnail lazily. To render a whole grouped product page, query the product and select `groupedProducts` — [Get Product](/api/graphql-api/shop/queries/get-product) returns every member with the parent in one request.

### Two Products in Every Row

A grouped row references two products and it matters which is which:

- `product` is the **parent** — the grouped-type product the shopper is looking at.
- `associatedProduct` is the **child** — the simple product being offered inside it, and the one that carries the name, SKU, price and images you render.

Selecting the wrong one gives you the grouped parent's own figures, which for a grouped product are a price *range* rather than a price.

## Authentication

This query is public. Send the storefront key on the request; no `Authorization` header is needed:

```
X-STOREFRONT-KEY: <storefrontKey>
```

Confirmed from the package source: the resource declares no `security` expression, and the package's own tests exercise it with the storefront key alone. See [Authentication](/api/graphql-api/authentication).

Nothing narrows the result to a storefront-visible product — a row is returned by ID whatever the visibility of the parent or the child. Read `associatedProduct` if that matters to your client.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `ID!` | ✅ Yes | Identifier of the row — the IRI form (`/api/shop/product-grouped-products/1`) or the numeric ID as a string (`"1"`). An unknown ID is an error, not a `null`. |

See [Identifiers](/api/graphql-api/identifiers) for which form to store and which to send back.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier — `/api/shop/product-grouped-products/1`. |
| `_id` | `Int!` | Numeric row ID. |
| `qty` | `Int!` | Default quantity of the child offered on the parent's page. The shopper may change it before adding to the cart. |
| `sortOrder` | `Int!` | Position of the child among the parent's members. |
| `product` | `Product` | The grouped-type parent that owns the row. |
| `associatedProduct` | `Product` | The child product being offered. Everything saleable about the member is read here. |

The row has no name, no SKU and no price of its own. A grouped member is always a simple product, so the usual simple-product fields — `price`, `specialPrice`, `images`, `inStock` — are all available through `associatedProduct`.

## Error Handling

An unknown ID is an **error**, not an empty result. The package's own test asserts the shape: the response is HTTP 200, `data.productGroupedProduct` is `null`, and `errors` is non-empty with `productGroupedProduct` in the entry's `path`.

```json
{
  "data": {
    "productGroupedProduct": null
  },
  "errors": [
    {
      "path": ["productGroupedProduct"]
    }
  ]
}
```

The message text is generated by the framework's item resolver and is not asserted anywhere in the package, so treat a `null` payload alongside an `errors` entry as the not-found signal rather than matching on the wording.

## Related Resources

- [List Grouped-Product Members](/api/graphql-api/shop/queries/get-product-grouped-products) — every row in the store, cursor-paginated
- [Get Product](/api/graphql-api/shop/queries/get-product) — the whole grouped product in one request
- [List Product Images](/api/graphql-api/shop/queries/get-product-images) — the gallery of the child product, read directly
- [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart) — how a grouped product's members reach the cart
