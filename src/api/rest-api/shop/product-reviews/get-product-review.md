---
outline: false
examples:
  - id: get-product-review
    title: Get a Single Product Review by ID
    description: Retrieve detailed information for a specific product review.
    request: |
      GET /api/shop/reviews/1
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
    response: |
      HTTP/1.1 200 OK

      {
        "id": 40,
        "name": "John Doe",
        "title": "Great air fryer",
        "rating": 4,
        "comment": "Cooks evenly and cleans easily.",
        "status": "approved",
        "createdAt": "2026-08-07T16:04:39+05:30",
        "updatedAt": "2026-08-07T16:04:51+05:30"
      }
    commonErrors:
      - error: 404 Not Found
        cause: No review carries that ID, or the review is not approved
        solution: Use the ID of an approved review returned by List Reviews for a Product
      - error: 401 Unauthorized
        cause: The storefront key header was missing or wrong
        solution: Send X-STOREFRONT-KEY on the request

---

# Get a Single Product Review by ID

Retrieve detailed information for a specific **approved** product review. A review that is unknown, still pending, or disapproved answers `404`.

While **Censor Reviewer Name** is on (Configuration → Catalog → Products → Review; core's default), the reviewer's name comes back censored as the storefront shows it, so `John Doe` becomes `J*** D**`. The review's own author still sees their name in full.

## Endpoint

```
GET /api/shop/reviews/{id}
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | The review to read. No product ID is part of the path. |

## Response Fields (200 OK)

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Review ID. |
| `name` | string | Display name the reviewer submitted. |
| `title` | string | Review headline. |
| `comment` | string | Review body. |
| `rating` | integer | Star rating, 1 to 5. |
| `status` | string | Always `approved` — this endpoint serves no other status. |
| `createdAt` / `updatedAt` | string | ISO 8601 timestamps. |

The product and customer behind a review are not part of this payload — there is no `productId`, no `customerId`, and no reviewer email. Helpfulness voting does not exist in the storefront API, so there are no vote counts either.

This endpoint is public but **filtered by status**: only an approved review is served. A pending or disapproved review answers `404` here, exactly as an unknown ID does, so a client cannot tell the two apart.

## Use Cases

- **Deep link to one review** — a "permalink" route can render from this single call.
- **Confirm a review went live** — a `200` here means the review is approved; a `404` means it is not, which is enough to drive an "awaiting approval" state.

## Best Practices

- **Do not use it to build a review list** — the payload names neither the product nor the author, so listing per product is [List Reviews for a Product](/api/rest-api/shop/product-reviews/get-product-reviews).
- **Do not use it to read back a fresh submission** — a new review is `pending`, so this answers `404` until an admin approves it. Show the customer their own pending review through [Customer Reviews](/api/rest-api/shop/customer-reviews/get-customer-reviews) instead.

## Related Resources

- [List Reviews for a Product](/api/rest-api/shop/product-reviews/get-product-reviews) — approved only by default
- [Create a Product Review](/api/rest-api/shop/product-reviews/create-product-review) — submit a review; it starts as pending
- [Update an Existing Product Review](/api/rest-api/shop/product-reviews/update-product-review) — edit the customer's own review
