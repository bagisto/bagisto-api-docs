---
outline: false
examples:
  - id: list-downloadable-links
    title: List Downloadable Links Across the Catalog
    description: Page the store-wide table of purchasable downloadable links with their prices and sample files.
    query: |
      query ProductDownloadableLinks($first: Int, $after: String) {
        productDownloadableLinks(first: $first, after: $after) {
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
              price
              formattedPrice
              downloads
              sortOrder
              sampleType
              sampleFileName
              sampleFileUrl
              sampleUrl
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
          "productDownloadableLinks": {
            "totalCount": 3,
            "pageInfo": {
              "hasNextPage": true,
              "endCursor": "MA=="
            },
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "id": "/api/shop/product-downloadable-links/2",
                  "_id": 2,
                  "type": "url",
                  "price": 69,
                  "formattedPrice": "$69.00",
                  "downloads": 10,
                  "sortOrder": 0,
                  "sampleType": "file",
                  "sampleFileName": "Personal Finance.pdf",
                  "sampleFileUrl": "https://api-demo.bagisto.com/api/downloadable/download-sample/link/2",
                  "sampleUrl": null,
                  "translation": {
                    "title": "Full eBook PDF"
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
  - id: list-one-products-downloadable-links
    title: List the Downloadable Links of One Product
    description: Read a single downloadable product's purchasable links through the product's own downloadableLinks field — the entry point the schema recommends.
    query: |
      query DownloadableProductLinks($id: ID!) {
        product(id: $id) {
          _id
          name
          sku
          type
          price
          downloadableLinks {
            totalCount
            edges {
              node {
                _id
                type
                price
                formattedPrice
                sampleType
                sampleFileUrl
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
            "price": 70,
            "downloadableLinks": {
              "totalCount": 1,
              "edges": [
                {
                  "node": {
                    "_id": 2,
                    "type": "url",
                    "price": 69,
                    "formattedPrice": "$69.00",
                    "sampleType": "file",
                    "sampleFileUrl": "https://api-demo.bagisto.com/api/downloadable/download-sample/link/2",
                    "translation": {
                      "title": "Full eBook PDF"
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
        cause: The product is not a downloadable-type product, so it owns no links
        solution: Check that type is downloadable before rendering the link picker
---

# List Downloadable Links

## About

The `productDownloadableLinks` query returns **every downloadable link of every downloadable product in the store**, ordered by ID. A downloadable link is one purchasable file or URL attached to a downloadable-type product: the shopper buys the product and the links come with it.

The SDL points elsewhere first: *read one product's links through its `downloadableLinks` field instead*, which returns the first page of that product. A product detail page wants one product's links, and [Get Product](/api/graphql-api/shop/queries/get-product) returns them with the name, price and samples in a single request. This root collection is for the work a product query cannot do — reconciling the link table, auditing the catalog, or paging a product's links past the first page.

**What this query does not return is the file itself.** A link's `url`, `file` and `fileName` are withheld from the catalog by design: the resource hides them with the comment *"Paid link content is served to buyers only, never with the catalog."* The GraphQL type declares no `url` field at all, even though the REST representation of the same record shows one. To obtain the URL that actually downloads a purchased link, use [Get the Download URL of a Purchased Product](/api/graphql-api/shop/mutations/create-downloadable-product-download-link), which checks the customer bought it first.

What *is* public is the **sample**: `sampleType`, `sampleFile`, `sampleFileName`, `sampleFileUrl` and `sampleUrl` describe the preview a visitor may open before buying.

## Authentication

This query is public. Send the storefront key on the request; no `Authorization` header is needed:

```
X-STOREFRONT-KEY: <storefrontKey>
```

Confirmed from the package source: despite the purchase-gated subject matter, the resource declares no `security` expression, and the package's own tests exercise it with the storefront key alone. The gate is on the *content*, not on the catalog row — the file columns are hidden, so the row is safe to serve publicly. See [Authentication](/api/graphql-api/authentication); a customer token is only needed for the download mutation.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `first` | `Int` | ❌ No | Take the first N rows, after `after` when it is given. Default `10`, capped at `50`. A `first` of `0` returns an empty page. |
| `after` | `String` | ❌ No | Start after this cursor — normally the previous page's `endCursor`. |
| `last` | `Int` | ❌ No | Take the last N rows when `before` is absent, or the N rows before `before`. Default `10`, capped at `50`. |
| `before` | `String` | ❌ No | End before this cursor. |

There is no argument that filters by product. To scope the list to one product, query the product and select `downloadableLinks`, as the second example does.

## Possible Returns

`ProductDownloadableLinkCursorConnection` declares only the three connection fields; the rows sit behind `edges { node { … } }`.

| Field | Type | Description |
|-------|------|-------------|
| `edges` | `[ProductDownloadableLinkEdge]` | Link edges for the current page. |
| `edges.cursor` | `String!` | Cursor for this row, used as `after` on the next request. |
| `edges.node` | `ProductDownloadableLink` | A single downloadable link — fields below. |
| `pageInfo` | `ProductDownloadableLinkPageInfo!` | Pagination metadata. |
| `pageInfo.hasNextPage` | `Boolean!` | Whether more rows follow this page. |
| `pageInfo.hasPreviousPage` | `Boolean!` | Whether rows precede this page. |
| `pageInfo.startCursor` | `String` | Cursor of the first row on the page. |
| `pageInfo.endCursor` | `String` | Cursor of the last row on the page. |
| `totalCount` | `Int!` | Total downloadable links in the store, not on the page. |

### `ProductDownloadableLink` Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier — `/api/shop/product-downloadable-links/2`. |
| `_id` | `Int!` | Numeric link ID. This is the key [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart) expects in its `links` argument. |
| `type` | `String!` | Where the paid content lives — `url` or `file`. |
| `price` | `Float` | Price of the link on its own, converted to the requested currency by the resource. |
| `formattedPrice` | `String` | The same price rendered in the channel's currency format. |
| `downloads` | `Int!` | How many times the buyer may download the link. |
| `sortOrder` | `Int` | Position of the link on the product page. |
| `sampleType` | `String` | Where the free preview lives — `url` or `file`, or `null` when there is no sample. |
| `sampleFile` | `String` | Stored path of the sample file, when the sample is a file. |
| `sampleFileName` | `String` | Original name of the sample file, suitable for a download prompt. |
| `sampleFileUrl` | `String` | Absolute URL that serves the sample file, or `null` when the link has no sample file. The package routes it through its own download endpoint because samples live on the private disk. |
| `sampleUrl` | `String` | The sample's external URL, when the sample is a URL rather than a file. |
| `fileUrl` | `String` | Declared on the type, but the resource marks the property non-readable. Treat it as unavailable and use the download mutation instead — see the note below. |
| `createdAt` | `String` | Creation timestamp of the link row. |
| `updatedAt` | `String` | Last-update timestamp of the link row. |
| `product` | `Product` | The downloadable product that owns the link. |
| `translation` | `ProductDownloadableLinkTranslation` | A single stored title row. Select `title` on it — `ProductDownloadableLink` declares no `title` field for reading. |
| `translations` | `ProductDownloadableLinkTranslationCursorConnection` | Every stored title, one row per locale. |

### Fields the Catalog Withholds

| Field | Status |
|---|---|
| `url` | Not declared on the GraphQL type. The REST example for the same record shows it; do not expect it here. |
| `file`, `fileName` | Hidden by the resource. Not declared for reading on the GraphQL type. |
| `fileUrl` | Declared in the schema, but the resource's getter carries `readable: false`, so selecting it is valid GraphQL that is not expected to carry the paid file. We could not run the query to confirm what it resolves to; treat the value as unreliable and do not build against it. |

### Titles and Locales

`translation` on a downloadable link is a plain one-to-one relation with **no locale constraint** — unlike a bundle option, nothing resolves it to the current locale. When a link has titles in more than one locale, read `translations` and pick the row whose `locale` you want rather than trusting `translation`. This differs from `ProductBundleOption`, where the resource does resolve the current locale.

## Related Resources

- [Get a Single Downloadable Link](/api/graphql-api/shop/queries/get-product-downloadable-link) — one link by ID or IRI
- [List Downloadable Samples](/api/graphql-api/shop/queries/get-product-downloadable-samples) — the product-level preview files
- [Get the Download URL of a Purchased Product](/api/graphql-api/shop/mutations/create-downloadable-product-download-link) — the purchase-gated download
- [Get Product](/api/graphql-api/shop/queries/get-product) — the recommended entry point for one product's links
- [Cursor Pagination](/api/graphql-api/pagination) — the connection shape and the page-size limits
