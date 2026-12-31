---
outline: false
examples:
  - id: list-compare-items
    title: List Compare Items
    description: Retrieve the authenticated customer's product comparison list.
    request: |
      GET /api/shop/compare-items
      Accept: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer <accessToken>
    response: |
      HTTP/1.1 200 OK
      X-Total-Count: 2
      X-Page: 1
      X-Per-Page: 10
      X-Total-Pages: 1

      [
        {
          "id": 155,
          "createdAt": "2026-08-07T15:56:42+05:30",
          "updatedAt": "2026-08-07T15:56:42+05:30",
          "product": {
            "id": 126,
            "sku": "SKU-126",
            "name": "Sample Product 126",
            "price": 24.99,
            "formattedPrice": "$24.99",
            "isSaleable": true,
            "onSale": 0,
            "averageRating": 4.5,
            "totalRating": 9,
            "reviewsCount": 2
          },
          "customer": "/api/shop/customers/122"
        },
        {
          "id": 156,
          "createdAt": "2026-08-07T15:57:10+05:30",
          "updatedAt": "2026-08-07T15:57:10+05:30",
          "product": {
            "id": 127,
            "sku": "SKU-127",
            "name": "Sample Product 127",
            "price": 24.99,
            "formattedPrice": "$24.99",
            "isSaleable": true,
            "onSale": 0,
            "averageRating": 4.5,
            "totalRating": 9,
            "reviewsCount": 2
          },
          "customer": "/api/shop/customers/122"
        }
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: No customer Bearer token was sent, or it has expired
        solution: Log the customer in; guests hold no comparison list
      - error: Empty array
        cause: The customer has added nothing to compare
        solution: This is a normal empty state, not an error

---

# List Compare Items

Retrieve the products in the authenticated customer's comparison list.

## Endpoint

```
GET /api/shop/compare-items
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | Customer Bearer token (`Bearer <accessToken>`) |

## Query Parameters

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `page` | No | `1` | Collection page number. |
| `per_page` | No | `10` | Rows per page, up to `50`. |

## Response

A bare JSON array of comparison rows. Each row embeds the product as a card (name, price and rating figures) and identifies the customer by a path reference.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Comparison row ID. Use it on [Get a Compare Item](/api/rest-api/shop/compare/get) and [Remove a Compare Item](/api/rest-api/shop/compare/delete). |
| `product` | object | The compared product as a card: `id`, `sku`, `name`, `price`, `formattedPrice`, `isSaleable`, `onSale`, `averageRating`, `totalRating` and `reviewsCount`. The review figures are loaded with the page, not per product. |
| `customer` | string | Path of the owning customer. |
| `createdAt` / `updatedAt` | string | ISO 8601 timestamps. |

Pagination is reported in headers, not in the body: `X-Total-Count`, `X-Page`, `X-Per-Page`, `X-Total-Pages`.

Unlike the wishlist, the comparison list is **not scoped to a channel** — the same rows come back on every channel.

Over GraphQL the same rows expose `product` and `customer` as nested objects, and you choose their fields in one query — see [List Compare Items](/api/graphql-api/shop/queries/get-compare-items) in the GraphQL reference.

## Use Cases

- **Comparison table** — read the rows, take the numeric ID from the end of each `product` path, and fetch those products with their attribute values to build the table columns.
- **"Compare (n)" badge** — read `X-Total-Count`; the array holds only the current page.

## Best Practices

- **Do not expect product attributes here** — the row is a pointer, so a comparison view always needs a second round of product fetches, or the GraphQL query instead.
- **Fetch the products in one call** — the product listing endpoint accepts filters, so a single request can return every compared product rather than one request per row.
- **Keep the row `id` alongside the product ID** — deletion addresses the comparison row, not the product.

## Related Resources

- [Get a Compare Item](/api/rest-api/shop/compare/get) — one comparison row by id
- [Add a Product to Compare List](/api/rest-api/shop/compare/create) — add a product to the comparison list
- [Remove a Compare Item](/api/rest-api/shop/compare/delete) — remove one comparison row
- [Delete All Compare Items](/api/rest-api/shop/compare/delete-all) — clear the whole comparison list
