---
outline: false
examples:
  - id: get-compare-item
    title: Get a Compare Item
    description: Retrieve a specific compare item by its ID.
    request: |
      GET /api/shop/compare-items/37
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer <accessToken>
    response: |
      HTTP/1.1 200 OK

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
      }
    commonErrors:
      - error: 404 Not Found — Compare item not found
        cause: No such row
        solution: Use an ID returned by List Compare Items for this customer
      - error: 403 Forbidden
        cause: The record belongs to another customer
        solution: Use an id from this customer's own list
      - error: 401 Unauthorized
        cause: No customer Bearer token was sent, or it has expired
        solution: Log the customer in; guests hold no comparison list

---

# Get a Compare Item

Retrieve a single compare item by ID.

## Endpoint

```
GET /api/shop/compare-items/{id}
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | Customer Bearer token (`Bearer <accessToken>`) |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | Compare item ID |

## Response Fields (200 OK)

One comparison row. The `product` is the same embedded card the list returns; the `customer` is a path reference.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Comparison row ID. |
| `product` | object | The compared product's card: `id`, `sku`, `name`, `price`, `formattedPrice`, `isSaleable`, `onSale` and the rating fields. |
| `customer` | string | Path of the owning customer. |
| `createdAt` / `updatedAt` | string | ISO 8601 timestamps. |

A row belonging to another customer answers `403`. An ID that does not exist answers `404`.

## Use Cases

- **Confirm a row still exists** — before offering "remove", check the ID rather than reacting to a `404` mid-action.

## Best Practices

- **Prefer the list endpoint** — this returns the same four fields for one row, so fetching the whole list is usually one call instead of many.
- **Read `403` as "not yours" and `404` as "not there"** — the two answers are different.

## Related Resources

- [List Compare Items](/api/rest-api/shop/compare/list) — the customer's comparison rows
- [Add a Product to Compare List](/api/rest-api/shop/compare/create) — add a product to the comparison list
- [Remove a Compare Item](/api/rest-api/shop/compare/delete) — remove one comparison row
