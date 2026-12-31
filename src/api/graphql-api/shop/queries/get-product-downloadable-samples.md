---
outline: false
examples:
  - id: list-downloadable-samples
    title: List Downloadable Samples Across the Catalog
    description: Page the store-wide table of free preview files, ordered by ID, with the URL that serves each one.
    query: |
      query ProductDownloadableSamples($first: Int, $after: String) {
        productDownloadableSamples(first: $first, after: $after) {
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
              file
              fileName
              fileUrl
              url
              sortOrder
              translation {
                title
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
          "productDownloadableSamples": {
            "totalCount": 2,
            "pageInfo": {
              "hasNextPage": true,
              "endCursor": "MA=="
            },
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "id": "/api/shop/product-downloadable-samples/1",
                  "_id": 1,
                  "type": "file",
                  "file": "product_downloadable_links/2506/1apTXUkt2ugCISKHadT5Fmp4EwU7YeWYY2wb4mNs.pdf",
                  "fileName": "document.pdf",
                  "fileUrl": "https://api-demo.bagisto.com/api/downloadable/download-sample/sample/1",
                  "url": null,
                  "sortOrder": 0,
                  "translation": {
                    "title": ""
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
  - id: list-one-products-downloadable-samples
    title: List the Samples of One Product
    description: Read a single downloadable product's preview files through the product's own downloadableSamples field — the entry point the schema recommends.
    query: |
      query DownloadableProductSamples($id: ID!) {
        product(id: $id) {
          _id
          name
          sku
          type
          downloadableSamples {
            totalCount
            edges {
              node {
                _id
                type
                file
                fileUrl
                url
                translation {
                  title
                }
              }
            }
          }
        }
      }
    variables: |
      {
        "id": "/api/shop/products/2506"
      }
    response: |
      {
        "data": {
          "product": {
            "_id": 2506,
            "name": "Complete Personal Finance Guide (eBook PDF)",
            "sku": "COMPLETE-PERSONAL-FINANCE-GUIDE-EBOOK",
            "type": "downloadable",
            "downloadableSamples": {
              "totalCount": 1,
              "edges": [
                {
                  "node": {
                    "_id": 1,
                    "type": "file",
                    "file": "product_downloadable_links/2506/1apTXUkt2ugCISKHadT5Fmp4EwU7YeWYY2wb4mNs.pdf",
                    "fileUrl": "https://api-demo.bagisto.com/api/downloadable/download-sample/sample/1",
                    "url": null,
                    "translation": {
                      "title": ""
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
        cause: The product is not a downloadable-type product, or the merchant attached no product-level samples
        solution: Fall back to the per-link samples on downloadableLinks, which are a separate set of files
---

# List Downloadable Samples

## About

The `productDownloadableSamples` query returns **every downloadable sample of every downloadable product in the store**, ordered by ID. A sample is a free preview file or URL attached to a downloadable-type product, visible to every visitor **before** they buy anything.

The SDL names the better route: *read one product's samples through its `downloadableSamples` field instead*, which returns the first page of that product. A product detail page wants one product's samples, and [Get Product](/api/graphql-api/shop/queries/get-product) returns them with the links, the name and the price in a single request. This root collection is for the work a product query cannot do — reconciling the sample table, auditing the catalog, or paging a product's samples past the first page.

### Two Kinds of Sample

Bagisto stores previews in two places, and this query covers only one of them:

| Where it lives | Read it through | Scope |
|---|---|---|
| **Product-level sample** | `productDownloadableSamples`, or `product { downloadableSamples }` | Previews the product as a whole |
| **Per-link sample** | The `sample*` fields on [a downloadable link](/api/graphql-api/shop/queries/get-product-downloadable-link) | Previews one purchasable link |

A product may have both, neither, or only one. Render both sets if you want the shopper to see every preview the merchant uploaded.

## Authentication

This query is public. Send the storefront key on the request; no `Authorization` header is needed:

```
X-STOREFRONT-KEY: <storefrontKey>
```

Confirmed from the package source: the resource declares no `security` expression, and the package's own tests exercise it with the storefront key alone. Samples are meant to be read before purchase, so nothing here is gated. See [Authentication](/api/graphql-api/authentication).

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `first` | `Int` | ❌ No | Take the first N rows, after `after` when it is given. Default `10`, capped at `50`. A `first` of `0` returns an empty page. |
| `after` | `String` | ❌ No | Start after this cursor — normally the previous page's `endCursor`. |
| `last` | `Int` | ❌ No | Take the last N rows when `before` is absent, or the N rows before `before`. Default `10`, capped at `50`. |
| `before` | `String` | ❌ No | End before this cursor. |

There is no argument that filters by product. To scope the list to one product, query the product and select `downloadableSamples`, as the second example does.

## Possible Returns

`ProductDownloadableSampleCursorConnection` declares only the three connection fields; the rows sit behind `edges { node { … } }`.

| Field | Type | Description |
|-------|------|-------------|
| `edges` | `[ProductDownloadableSampleEdge]` | Sample edges for the current page. |
| `edges.cursor` | `String!` | Cursor for this row, used as `after` on the next request. |
| `edges.node` | `ProductDownloadableSample` | A single sample — fields below. |
| `pageInfo` | `ProductDownloadableSamplePageInfo!` | Pagination metadata. |
| `pageInfo.hasNextPage` | `Boolean!` | Whether more rows follow this page. |
| `pageInfo.hasPreviousPage` | `Boolean!` | Whether rows precede this page. |
| `pageInfo.startCursor` | `String` | Cursor of the first row on the page. |
| `pageInfo.endCursor` | `String` | Cursor of the last row on the page. |
| `totalCount` | `Int!` | Total samples in the store, not on the page. |

### `ProductDownloadableSample` Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier — `/api/shop/product-downloadable-samples/1`. |
| `_id` | `Int!` | Numeric sample ID. |
| `type` | `String!` | Where the sample lives — `file` or `url`. |
| `file` | `String` | Stored path of the sample file, when the sample is a file. |
| `fileName` | `String` | Original name of the file, suitable for a download prompt. |
| `fileUrl` | `String` | Absolute URL that serves the file, or `null` when the sample has no file. Routed through the package's own download endpoint because samples live on the private disk. |
| `url` | `String` | The sample's external URL, when the sample is a URL rather than a file. Unlike a downloadable *link*, a sample does declare `url` — nothing about it is purchase-gated. |
| `sortOrder` | `Int` | Position of the sample on the product page. |
| `createdAt` | `String` | Creation timestamp of the sample row. |
| `updatedAt` | `String` | Last-update timestamp of the sample row. |
| `product` | `Product` | The downloadable product that owns the sample. |
| `translation` | `ProductDownloadableSampleTranslation` | A single stored title row. Select `title` on it — `ProductDownloadableSample` declares no `title` field for reading. |
| `translations` | `ProductDownloadableSampleTranslationCursorConnection` | Every stored title, one row per locale. |

`file` and `url` are mutually exclusive in practice: `type` says which one the merchant filled in, and the other comes back `null`. Branch on `type` rather than probing both.

### Titles and Locales

`translation` on a sample is a plain one-to-one relation with **no locale constraint** — nothing resolves it to the current locale, and an unnamed sample stores an empty string rather than `null`. When a sample has titles in more than one locale, read `translations` and pick the row whose `locale` you want.

## Related Resources

- [Get a Single Downloadable Sample](/api/graphql-api/shop/queries/get-product-downloadable-sample) — one sample by ID or IRI
- [List Downloadable Links](/api/graphql-api/shop/queries/get-product-downloadable-links) — the purchasable links and their own per-link samples
- [Get Product](/api/graphql-api/shop/queries/get-product) — the recommended entry point for one product's samples
- [Cursor Pagination](/api/graphql-api/pagination) — the connection shape and the page-size limits
