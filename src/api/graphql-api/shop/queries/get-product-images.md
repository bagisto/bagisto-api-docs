---
outline: false
examples:
  - id: list-product-images-for-one-product
    title: List the Images of One Product
    description: Filter the image table down to a single product and read the public URL, alt text and position of each image.
    query: |
      query ProductImages($productId: Int) {
        productImages(product_id: $productId) {
          totalCount
          edges {
            node {
              id
              _id
              productId
              type
              path
              publicPath
              altText
              fileName
              position
            }
          }
        }
      }
    variables: |
      {
        "productId": 2516
      }
    response: |
      {
        "data": {
          "productImages": {
            "totalCount": 1,
            "edges": [
              {
                "node": {
                  "id": "/api/shop/product-images/855",
                  "_id": 855,
                  "productId": 2516,
                  "type": "images",
                  "path": "product/2516/5Kgto6KVm6FLMaaDEY6pwCcVoTIhX03D3OGDzwbf.webp",
                  "publicPath": "https://api-demo.bagisto.com/storage/product/2516/5Kgto6KVm6FLMaaDEY6pwCcVoTIhX03D3OGDzwbf.webp",
                  "altText": "Blue running shoe, side view",
                  "fileName": "5Kgto6KVm6FLMaaDEY6pwCcVoTIhX03D3OGDzwbf",
                  "position": 1
                }
              }
            ]
          }
        }
      }
    commonErrors:
      - error: Non-integer product_id
        cause: The product_id argument was sent as a string, which the Int argument rejects
        solution: Send product_id as an integer — the whole query answers null when the coercion fails
      - error: Empty edges
        cause: No image row exists for that product
        solution: Fall back to the product's baseImageUrl, or to a placeholder image
  - id: list-product-images-empty
    title: Handle a Product With No Images
    description: A product that carries no gallery rows answers with an empty connection rather than an error — the case every gallery component has to render.
    query: |
      query ProductImagesEmpty($productId: Int) {
        productImages(product_id: $productId) {
          totalCount
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            node {
              _id
              publicPath
            }
          }
        }
      }
    variables: |
      {
        "productId": 9999
      }
    response: |
      {
        "data": {
          "productImages": {
            "totalCount": 0,
            "pageInfo": {
              "hasNextPage": false,
              "endCursor": null
            },
            "edges": []
          }
        }
      }
    commonErrors:
      - error: Unreachable rows
        cause: The store holds more images than the ten rows this query returns, and there is no cursor argument to advance
        solution: Filter by product_id, or read the gallery through the product's own images connection, which does accept first and after
---

# List Product Images

## About

The `productImages` query returns product gallery images ordered by ID, optionally narrowed to one product with `product_id`. Each row carries the stored path, the public URL a browser can load, the position in the gallery and the alt text for the current locale.

Two things about this query are unusual and both change how you use it.

**It takes no pagination arguments.** The SDL declares exactly one argument, `product_id`. There is no `first`, no `after`, no `last`, no `before` — so the query returns **at most the first 10 rows** and there is no way to ask for the eleventh. `totalCount` still reports the full count, which makes an unfiltered call look like the start of a list it cannot finish. The response is shaped as a connection, with `edges`, `pageInfo` and `totalCount`, but `pageInfo.hasNextPage` describes a page you cannot reach from here. See [Fields That Are Not Connections](/api/graphql-api/pagination#fields-that-are-not-connections).

**A product's own `images` field is the better entry point.** The SDL's description for this query says so, and that field *does* take `first`, `after`, `last` and `before`. Reading a gallery through [Get Product](/api/graphql-api/shop/queries/get-product) also costs one request instead of two and returns the images beside the name, price and attributes you were going to render with them. Use `productImages` when you want images without the product — a lightweight gallery refresh, or an audit of the image table — and always with `product_id` set.

## Authentication

This query is public. Send the storefront key on the request; no `Authorization` header is needed:

```
X-STOREFRONT-KEY: <storefrontKey>
```

Confirmed from the package source: the resource declares no `security` expression, and the package's own test exercises it with the storefront key alone. See [Authentication](/api/graphql-api/authentication).

The rows are **not** filtered to storefront-visible products: the collection provider applies the `product_id` filter and nothing else, so an unfiltered call reads the image table across the catalog.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `product_id` | `Int` | ❌ No | Return only the images of this product. Omit it to read across the store — which, with no pagination, is rarely what you want. |

The argument is `product_id` in snake_case, not `productId`. A value that is not an integer fails argument coercion: the package's own test confirms that `productImages(product_id: "abc")` answers with a non-empty `errors` array and a `null` `productImages`.

There is no argument for position, type or locale. The alt text already resolves to the current locale; choose the locale with the request headers rather than with an argument.

## Possible Returns

`ProductImagesCursorConnection` declares only the three connection fields; the rows sit behind `edges { node { … } }`.

| Field | Type | Description |
|-------|------|-------------|
| `edges` | `[ProductImagesEdge]` | Image edges, at most ten of them. |
| `edges.cursor` | `String!` | Cursor for this row. Nothing on this query accepts it — the field is part of the connection shape, not a usable handle. |
| `edges.node` | `ProductImages` | A single image — fields below. |
| `pageInfo` | `ProductImagesPageInfo!` | Pagination metadata. |
| `pageInfo.hasNextPage` | `Boolean!` | Whether more rows exist. True does not mean you can fetch them from here. |
| `pageInfo.hasPreviousPage` | `Boolean!` | Whether rows precede this page. |
| `pageInfo.startCursor` | `String` | Cursor of the first row. |
| `pageInfo.endCursor` | `String` | Cursor of the last row. |
| `totalCount` | `Int!` | Total matching images — the whole table when `product_id` is omitted, not the ten rows returned. |

### `ProductImages` Fields

Note the plural type name: the resource is registered as `ProductImages`, so the node type is `ProductImages` even for a single row.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier — `/api/shop/product-images/855`. |
| `_id` | `Int!` | Numeric image ID. |
| `productId` | `Int!` | Numeric ID of the product the image belongs to. |
| `type` | `String` | Media type discriminator, `images` for a gallery image. |
| `path` | `String!` | Stored path on the disk, relative to the storage root. |
| `publicPath` | `String` | Absolute URL a browser can load. This is the field to put in a `src`. |
| `altText` | `String` | The image's description for the current locale, resolved from the image's translation rows. |
| `fileName` | `String` | File name without its extension, derived from `path`. |
| `position` | `Int!` | Position in the gallery — `1` is the first image. Sort on this rather than on `_id`. |

`path` and `publicPath` describe the same file: `path` is what the store recorded, `publicPath` is what a client can request. Build URLs from `publicPath` rather than concatenating a host onto `path`.

## Related Resources

- [List Product Videos](/api/graphql-api/shop/queries/get-product-videos) — the same shape for video media, with the same ten-row ceiling
- [Get Product](/api/graphql-api/shop/queries/get-product) — the product's own `images` connection, which does paginate
- [List Products](/api/graphql-api/shop/queries/get-products) — galleries for a page of products at once
- [Cursor Pagination](/api/graphql-api/pagination) — why this field is a connection that does not page
