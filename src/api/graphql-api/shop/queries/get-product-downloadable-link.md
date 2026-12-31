---
outline: false
examples:
  - id: get-downloadable-link
    title: Get a Downloadable Link With Its Sample
    description: Retrieve one purchasable link by its IRI, with its price, download allowance and the free sample a visitor may open before buying.
    query: |
      query ProductDownloadableLink($id: ID!) {
        productDownloadableLink(id: $id) {
          id
          _id
          type
          price
          formattedPrice
          downloads
          sortOrder
          sampleType
          sampleFile
          sampleFileName
          sampleFileUrl
          sampleUrl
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
        "id": "/api/shop/product-downloadable-links/2"
      }
    response: |
      {
        "data": {
          "productDownloadableLink": {
            "id": "/api/shop/product-downloadable-links/2",
            "_id": 2,
            "type": "url",
            "price": 69,
            "formattedPrice": "$69.00",
            "downloads": 10,
            "sortOrder": 0,
            "sampleType": "file",
            "sampleFile": "product_downloadable_links/2506/4aUxeYumTemSR3QwHHHGmdiHBG2qWek3KDR8fhYK.pdf",
            "sampleFileName": "Personal Finance.pdf",
            "sampleFileUrl": "https://api-demo.bagisto.com/api/downloadable/download-sample/link/2",
            "sampleUrl": null,
            "createdAt": "2026-04-03T00:14:55+05:30",
            "updatedAt": "2026-04-03T00:14:55+05:30",
            "translation": {
              "locale": "en",
              "title": "Full eBook PDF"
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
        cause: No downloadable link carries that ID
        solution: Take the ID from a product's downloadableLinks connection rather than constructing it
      - error: Null sampleFileUrl
        cause: The link has no sample file, so no sample download endpoint exists for it
        solution: Check sampleType before offering a preview, and read sampleUrl when the sample is a URL
  - id: get-downloadable-link-minimal
    title: Get a Link for a Cart Selection
    description: Retrieve only what a downloadable link picker needs — the numeric ID the cart expects, the title and the price.
    query: |
      query DownloadableLinkForCart($id: ID!) {
        productDownloadableLink(id: $id) {
          _id
          type
          price
          formattedPrice
          downloads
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
          "productDownloadableLink": {
            "_id": 2,
            "type": "url",
            "price": 69,
            "formattedPrice": "$69.00",
            "downloads": 10,
            "translation": {
              "title": "Full eBook PDF"
            }
          }
        }
      }
    commonErrors:
      - error: Empty title
        cause: No title row is stored for the link
        solution: Fall back to the product name when translation is null or its title is an empty string
---

# Get a Single Downloadable Link

## About

The `productDownloadableLink` query returns **one downloadable link** — a single purchasable file or URL attached to a downloadable-type product. The row carries the link's own price, how many times a buyer may download it, its sort order, and the free sample a visitor may open before buying.

Use this query when you already hold a link ID: re-reading one link after the shopper changed a selection, validating an ID before sending it to [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart), or fetching a sample lazily. To render a whole downloadable product page, query the product and select `downloadableLinks` — [Get Product](/api/graphql-api/shop/queries/get-product) returns every link, and the product-level samples, in one request.

**The paid content is not here.** The resource hides a link's `url`, `file` and `fileName` with the comment *"Paid link content is served to buyers only, never with the catalog."* The GraphQL type declares no `url` field at all, even though the REST representation of the same record shows one — do not carry that field across. To obtain the URL that actually downloads a purchased link, use [Get the Download URL of a Purchased Product](/api/graphql-api/shop/mutations/create-downloadable-product-download-link), which checks the customer bought it first.

## Authentication

This query is public. Send the storefront key on the request; no `Authorization` header is needed:

```
X-STOREFRONT-KEY: <storefrontKey>
```

Confirmed from the package source: despite the purchase-gated subject matter, the resource declares no `security` expression, and the package's own tests exercise it with the storefront key alone. The gate protects the *content*, not the catalog row — the file columns are hidden, so the row is safe to serve publicly. See [Authentication](/api/graphql-api/authentication); a customer token is only needed for the download mutation.

Nothing narrows the result to a storefront-visible product — a link is returned by ID whatever the visibility of the product that owns it.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `ID!` | ✅ Yes | Identifier of the link — the IRI form (`/api/shop/product-downloadable-links/2`) or the numeric ID as a string (`"2"`). An unknown ID is an error, not a `null`. |

See [Identifiers](/api/graphql-api/identifiers) for which form to store and which to send back.

## Possible Returns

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
| `fileUrl` | `String` | Declared on the type, but the resource marks the property non-readable — see below. |
| `createdAt` | `String` | Creation timestamp of the link row. |
| `updatedAt` | `String` | Last-update timestamp of the link row. |
| `product` | `Product` | The downloadable product that owns the link. |
| `translation` | `ProductDownloadableLinkTranslation` | A single stored title row. |
| `translation.locale` | `String!` | Locale code of that row. |
| `translation.title` | `String` | The link's shopper-facing title. `ProductDownloadableLink` declares no `title` field for reading — read it here. |
| `translation.downloadableLink` | `ProductDownloadableLink` | Back-reference to the link. |
| `translations` | `ProductDownloadableLinkTranslationCursorConnection` | Every stored title, one row per locale. |

### Fields the Catalog Withholds

| Field | Status |
|---|---|
| `url` | Not declared on the GraphQL type. The REST example for the same record shows it; it does not exist here. |
| `file`, `fileName` | Hidden by the resource. Not declared for reading on the GraphQL type. |
| `fileUrl` | Declared in the schema, but the resource's getter carries `readable: false`, so selecting it is valid GraphQL that is not expected to carry the paid file. We could not run the query to confirm what it resolves to; treat the value as unreliable and do not build against it. |

### Titles and Locales

`translation` on a downloadable link is a plain one-to-one relation with **no locale constraint** — unlike a bundle option, nothing resolves it to the current locale. When a link has titles in more than one locale, read `translations` and pick the row whose `locale` you want rather than trusting `translation`.

## Error Handling

An unknown ID is an **error**, not an empty result. The package's own test asserts the shape: the response is HTTP 200, `data.productDownloadableLink` is `null`, and `errors` is non-empty with `productDownloadableLink` in the entry's `path`.

```json
{
  "data": {
    "productDownloadableLink": null
  },
  "errors": [
    {
      "path": ["productDownloadableLink"]
    }
  ]
}
```

The message text is generated by the framework's item resolver and is not asserted anywhere in the package, so treat a `null` payload alongside an `errors` entry as the not-found signal rather than matching on the wording.

## Related Resources

- [List Downloadable Links](/api/graphql-api/shop/queries/get-product-downloadable-links) — every link in the store, cursor-paginated
- [Get a Single Downloadable Sample](/api/graphql-api/shop/queries/get-product-downloadable-sample) — a product-level preview file
- [Get the Download URL of a Purchased Product](/api/graphql-api/shop/mutations/create-downloadable-product-download-link) — the purchase-gated download
- [Get Product](/api/graphql-api/shop/queries/get-product) — the whole downloadable product in one request
- [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart) — where the selected link IDs are sent
