---
outline: false
examples:
  - id: get-downloadable-sample
    title: Get a Downloadable Sample With Its Download URL
    description: Retrieve one free preview file by its IRI, with the URL that serves it and the product it previews.
    query: |
      query ProductDownloadableSample($id: ID!) {
        productDownloadableSample(id: $id) {
          id
          _id
          type
          file
          fileName
          fileUrl
          url
          sortOrder
          createdAt
          updatedAt
          translation {
            locale
            title
          }
          product {
            _id
            name
            sku
            type
          }
        }
      }
    variables: |
      {
        "id": "/api/shop/product-downloadable-samples/1"
      }
    response: |
      {
        "data": {
          "productDownloadableSample": {
            "id": "/api/shop/product-downloadable-samples/1",
            "_id": 1,
            "type": "file",
            "file": "product_downloadable_links/2506/1apTXUkt2ugCISKHadT5Fmp4EwU7YeWYY2wb4mNs.pdf",
            "fileName": "document.pdf",
            "fileUrl": "https://api-demo.bagisto.com/api/downloadable/download-sample/sample/1",
            "url": null,
            "sortOrder": 0,
            "createdAt": "2026-04-03T00:14:55+05:30",
            "updatedAt": "2026-04-03T00:14:55+05:30",
            "translation": {
              "locale": "en",
              "title": ""
            },
            "product": {
              "_id": 2506,
              "name": "Complete Personal Finance Guide (eBook PDF)",
              "sku": "COMPLETE-PERSONAL-FINANCE-GUIDE-EBOOK",
              "type": "downloadable"
            }
          }
        }
      }
    commonErrors:
      - error: NOT_FOUND
        cause: No downloadable sample carries that ID
        solution: Take the ID from a product's downloadableSamples connection rather than constructing it
      - error: Null fileUrl
        cause: The sample has no stored file, because it is a URL sample
        solution: Branch on type and read url when it is url rather than file
  - id: get-downloadable-sample-url-type
    title: Get a URL-Type Sample
    description: Retrieve a sample hosted outside the store by its numeric ID, where url carries the address and the file fields are empty.
    query: |
      query UrlDownloadableSample($id: ID!) {
        productDownloadableSample(id: $id) {
          _id
          type
          file
          fileName
          fileUrl
          url
          translation {
            title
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
          "productDownloadableSample": {
            "_id": 2,
            "type": "url",
            "file": null,
            "fileName": null,
            "fileUrl": null,
            "url": "https://example.com/sample.pdf",
            "translation": {
              "title": "Chapter 1 preview"
            }
          }
        }
      }
    commonErrors:
      - error: Empty title
        cause: No title row is stored for the sample
        solution: Fall back to fileName, or to the product name, when title is an empty string
---

# Get a Single Downloadable Sample

## About

The `productDownloadableSample` query returns **one downloadable sample** — a free preview file or URL attached to a downloadable-type product. Samples exist to be read before a purchase, so nothing about this record is gated: the stored path, the serving URL and the external address are all public.

Use this query when you already hold a sample ID: opening one preview from a list, re-reading a sample after a locale change, or resolving the URL to hand to a download button. To render a whole downloadable product page, query the product and select `downloadableSamples` — [Get Product](/api/graphql-api/shop/queries/get-product) returns every sample, and every purchasable link, in one request.

### Not the Same as a Link's Sample

A downloadable product carries previews in two places. This query reads the **product-level** samples. The previews attached to an individual purchasable link live on that link's own `sampleType`, `sampleFile`, `sampleFileName`, `sampleFileUrl` and `sampleUrl` fields — see [Get a Single Downloadable Link](/api/graphql-api/shop/queries/get-product-downloadable-link). The two sets are stored separately and a product may have either, both or neither.

## Authentication

This query is public. Send the storefront key on the request; no `Authorization` header is needed:

```
X-STOREFRONT-KEY: <storefrontKey>
```

Confirmed from the package source: the resource declares no `security` expression, and the package's own tests exercise it with the storefront key alone. See [Authentication](/api/graphql-api/authentication).

Nothing narrows the result to a storefront-visible product — a sample is returned by ID whatever the visibility of the product that owns it.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `ID!` | ✅ Yes | Identifier of the sample — the IRI form (`/api/shop/product-downloadable-samples/1`) or the numeric ID as a string (`"1"`). An unknown ID is an error, not a `null`. |

See [Identifiers](/api/graphql-api/identifiers) for which form to store and which to send back.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier — `/api/shop/product-downloadable-samples/1`. |
| `_id` | `Int!` | Numeric sample ID. |
| `type` | `String!` | Where the sample lives — `file` or `url`. Branch on this before reading the others. |
| `file` | `String` | Stored path of the sample file, when the sample is a file. |
| `fileName` | `String` | Original name of the file, suitable for a download prompt. |
| `fileUrl` | `String` | Absolute URL that serves the file, or `null` when the sample has no file. Routed through the package's own download endpoint because samples live on the private disk, where a plain storage URL would answer 404. |
| `url` | `String` | The sample's external URL, when the sample is a URL. Unlike a downloadable *link*, a sample does declare `url` — nothing about it is purchase-gated. |
| `sortOrder` | `Int` | Position of the sample on the product page. |
| `createdAt` | `String` | Creation timestamp of the sample row. |
| `updatedAt` | `String` | Last-update timestamp of the sample row. |
| `product` | `Product` | The downloadable product that owns the sample. |
| `translation` | `ProductDownloadableSampleTranslation` | A single stored title row. |
| `translation.locale` | `String!` | Locale code of that row. |
| `translation.title` | `String` | The sample's shopper-facing title. `ProductDownloadableSample` declares no `title` field for reading — read it here. An unnamed sample stores an empty string rather than `null`. |
| `translation.downloadableSample` | `ProductDownloadableSample` | Back-reference to the sample. |
| `translations` | `ProductDownloadableSampleTranslationCursorConnection` | Every stored title, one row per locale. |

### Titles and Locales

`translation` on a sample is a plain one-to-one relation with **no locale constraint** — nothing resolves it to the current locale. When a sample has titles in more than one locale, read `translations` and pick the row whose `locale` you want rather than trusting `translation`.

## Error Handling

An unknown ID is an **error**, not an empty result. The package's own test asserts the shape: the response is HTTP 200, `data.productDownloadableSample` is `null`, and `errors` is non-empty with `productDownloadableSample` in the entry's `path`.

```json
{
  "data": {
    "productDownloadableSample": null
  },
  "errors": [
    {
      "path": ["productDownloadableSample"]
    }
  ]
}
```

The message text is generated by the framework's item resolver and is not asserted anywhere in the package, so treat a `null` payload alongside an `errors` entry as the not-found signal rather than matching on the wording.

## Related Resources

- [List Downloadable Samples](/api/graphql-api/shop/queries/get-product-downloadable-samples) — every sample in the store, cursor-paginated
- [Get a Single Downloadable Link](/api/graphql-api/shop/queries/get-product-downloadable-link) — the purchasable link and its own per-link sample
- [Get the Download URL of a Purchased Product](/api/graphql-api/shop/mutations/create-downloadable-product-download-link) — the purchase-gated download of a paid link
- [Get Product](/api/graphql-api/shop/queries/get-product) — the whole downloadable product in one request
