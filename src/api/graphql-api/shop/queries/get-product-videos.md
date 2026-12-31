---
outline: false
examples:
  - id: list-product-videos-for-one-product
    title: List the Videos of One Product
    description: Filter the video table down to a single product and read the public URL and position of each clip.
    query: |
      query ProductVideos($productId: Int) {
        productVideos(product_id: $productId) {
          totalCount
          edges {
            node {
              id
              _id
              productId
              type
              path
              publicPath
              position
            }
          }
        }
      }
    variables: |
      {
        "productId": 5
      }
    response: |
      {
        "data": {
          "productVideos": {
            "totalCount": 1,
            "edges": [
              {
                "node": {
                  "id": "/api/shop/product-videos/12",
                  "_id": 12,
                  "productId": 5,
                  "type": "videos",
                  "path": "product/5/demo-clip.mp4",
                  "publicPath": "https://api-demo.bagisto.com/storage/product/5/demo-clip.mp4",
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
  - id: list-product-videos-empty
    title: Handle a Product With No Videos
    description: Most catalogs carry no video media at all, so the empty connection is the common answer rather than the exception.
    query: |
      query ProductVideosEmpty($productId: Int) {
        productVideos(product_id: $productId) {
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
        "productId": 2516
      }
    response: |
      {
        "data": {
          "productVideos": {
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
      - error: Empty edges
        cause: No video row exists for that product, which is the usual case
        solution: Render the image gallery alone and hide the video tab when totalCount is zero
---

# List Product Videos

## About

The `productVideos` query returns product video media ordered by ID, optionally narrowed to one product with `product_id`. Each row carries the stored path, the public URL a client can play, and the position of the clip.

Two things about this query are unusual and both change how you use it.

**It takes no pagination arguments.** The SDL declares exactly one argument, `product_id`. There is no `first`, no `after`, no `last`, no `before` — so the query returns **at most the first 10 rows** and there is no way to ask for the eleventh. `totalCount` still reports the full count, which makes an unfiltered call look like the start of a list it cannot finish. The response is shaped as a connection, with `edges`, `pageInfo` and `totalCount`, but `pageInfo.hasNextPage` describes a page you cannot reach from here. See [Fields That Are Not Connections](/api/graphql-api/pagination#fields-that-are-not-connections).

**A product's own `videos` field is the better entry point.** The SDL's description for this query says so, and that field *does* take `first`, `after`, `last` and `before`. Reading media through [Get Product](/api/graphql-api/shop/queries/get-product) also costs one request instead of two. Use `productVideos` when you want media without the product, and always with `product_id` set.

Video is optional in Bagisto and most catalogs carry none, so build for `totalCount: 0` first.

## Authentication

This query is public. Send the storefront key on the request; no `Authorization` header is needed:

```
X-STOREFRONT-KEY: <storefrontKey>
```

Confirmed from the package source: the resource declares no `security` expression, and the package's own test exercises it with the storefront key alone. See [Authentication](/api/graphql-api/authentication).

The rows are **not** filtered to storefront-visible products: the collection provider applies the `product_id` filter and nothing else, so an unfiltered call reads the video table across the catalog.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `product_id` | `Int` | ❌ No | Return only the videos of this product. Omit it to read across the store — which, with no pagination, is rarely what you want. |

The argument is `product_id` in snake_case, not `productId`. A value that is not an integer fails argument coercion: the package's own test confirms that `productVideos(product_id: "abc")` answers with a non-empty `errors` array and a `null` `productVideos`.

## Possible Returns

`ProductVideosCursorConnection` declares only the three connection fields; the rows sit behind `edges { node { … } }`.

| Field | Type | Description |
|-------|------|-------------|
| `edges` | `[ProductVideosEdge]` | Video edges, at most ten of them. |
| `edges.cursor` | `String!` | Cursor for this row. Nothing on this query accepts it — the field is part of the connection shape, not a usable handle. |
| `edges.node` | `ProductVideos` | A single video — fields below. |
| `pageInfo` | `ProductVideosPageInfo!` | Pagination metadata. |
| `pageInfo.hasNextPage` | `Boolean!` | Whether more rows exist. True does not mean you can fetch them from here. |
| `pageInfo.hasPreviousPage` | `Boolean!` | Whether rows precede this page. |
| `pageInfo.startCursor` | `String` | Cursor of the first row. |
| `pageInfo.endCursor` | `String` | Cursor of the last row. |
| `totalCount` | `Int!` | Total matching videos — the whole table when `product_id` is omitted, not the ten rows returned. |

### `ProductVideos` Fields

Note the plural type name: the resource is registered as `ProductVideos`, so the node type is `ProductVideos` even for a single row.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier — `/api/shop/product-videos/12`. |
| `_id` | `Int!` | Numeric video ID. |
| `productId` | `Int!` | Numeric ID of the product the video belongs to. |
| `type` | `String` | Media type discriminator, `videos` for a product video. |
| `path` | `String!` | Stored path on the disk, relative to the storage root. |
| `publicPath` | `String` | Absolute URL a client can play. This is the field to put in a `<video src>`. |
| `position` | `Int!` | Position in the media gallery — `1` is the first clip. Sort on this rather than on `_id`. |

A video row has **no `altText` and no `fileName`**: unlike `ProductImages`, the video type declares neither. Derive a caption from the product instead, and take the file name from the tail of `path` if you need one for a download prompt.

`path` and `publicPath` describe the same file: `path` is what the store recorded, `publicPath` is what a client can request. Build URLs from `publicPath` rather than concatenating a host onto `path`.

## Related Resources

- [List Product Images](/api/graphql-api/shop/queries/get-product-images) — the same shape for gallery images, with `altText` and `fileName` as well
- [Get Product](/api/graphql-api/shop/queries/get-product) — the product's own `videos` connection, which does paginate
- [List Products](/api/graphql-api/shop/queries/get-products) — media for a page of products at once
- [Cursor Pagination](/api/graphql-api/pagination) — why this field is a connection that does not page
