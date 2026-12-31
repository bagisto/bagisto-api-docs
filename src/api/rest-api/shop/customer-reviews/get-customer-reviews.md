---
outline: false
examples:
  - id: get-customer-reviews
    title: List Reviews Submitted by the Authenticated Customer
    description: Retrieve all product reviews submitted by the authenticated customer.
    request: |
      GET /api/shop/customer-reviews
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    response: |
      HTTP/1.1 200 OK

      [
        {
          "id": 44,
          "name": "John Doe",
          "title": "Solid",
          "rating": 4,
          "comment": "Works well.",
          "status": "approved",
          "createdAt": "2026-08-07T16:10:51+05:30",
          "updatedAt": "2026-08-07T16:10:51+05:30",
          "product": "/api/shop/products/127",
          "customer": "/api/shop/customers/122"
        }
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: The X-STOREFRONT-KEY header is missing, or the customer token is missing, invalid or expired
        solution: Send the storefront key, and a current accessToken — refresh it with POST /api/shop/customer/refresh when the error is access_token_expired
      - error: 403 Forbidden
        cause: invalid_key - the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid key for this channel and check the key's IP allow list.
      - error: 401 Unauthorized
        cause: No customer token was sent, or it is unknown, expired or revoked
        solution: Provide a valid X-STOREFRONT-KEY header and log the customer in

---

# List Reviews Submitted by the Authenticated Customer

Retrieve a paginated list of product reviews submitted by the authenticated customer. This is a **read-only, customer-scoped** resource — customers can only see their own reviews.

## Endpoint

```
GET /api/shop/customer-reviews
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | Bearer token (customer login required) |

## Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | integer | `1` | Collection page number. |
| `per_page` | integer | `10` | Items per page, up to 50. |

## Response

A bare JSON array of the customer's own reviews, newest first. The product and customer are **path references, not nested objects**.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Review ID. |
| `name` | string | Display name submitted with the review. |
| `title` / `comment` | string | Review text. |
| `rating` | integer | Star rating, 1 to 5. |
| `status` | string | `pending`, `approved`, or `disapproved`. |
| `product` | string | Path of the reviewed product, e.g. `/api/shop/products/127`. |
| `customer` | string | Path of the author — always the authenticated customer. |
| `createdAt` / `updatedAt` | string | ISO 8601 timestamps. |

Pagination is reported in headers: `X-Total-Count`, `X-Page`, `X-Per-Page`, `X-Total-Pages`. Walk the history with `page` and `per_page`, which defaults to 10 rows and is capped at 50. Over GraphQL the same rows are a cursor connection.

## Status Values

| Status | Description |
|--------|-------------|
| `pending` | Submitted and awaiting moderation. Not visible on the product page. |
| `approved` | Published on the storefront. |
| `disapproved` | Reviewed by an admin and not published. |

Unlike the product-review listing, this endpoint applies **no default status filter** — a customer sees all of their own reviews, pending ones included.

## Filters

REST takes no filters here — `page` and `per_page` are the only parameters, so narrow the rows client-side. GraphQL does filter: `customerReviews(status: "approved", rating: 5, first: 10) { … }` returns only published five-star reviews.

## Use Cases

- **"My reviews" in the account area** — call with no parameters; unapproved reviews are included, which is what lets the shopper see their own submission before it goes live.
- **"Awaiting approval" section** — the rows whose `status` is `pending` are the ones the shopper cannot yet see on the product page.
- **Link back to the product** — take the numeric ID from the end of the `product` path and fetch the product for its name and image; they are not in this payload.

## Best Practices

- **Do not expect product names here** — the row carries a path only, so a review history that shows product titles needs a second fetch per product.
- **Read `X-Total-Count` for the count** — the body carries one page of `per_page` rows, not the whole history.
- **Match on `disapproved`, not `rejected`** — that is the value the `status` field carries for a review an admin did not publish.

## Related Resources

- [Get One of the Customer's Reviews](/api/rest-api/shop/customer-reviews/get-customer-review) — one of the customer's own reviews
- [List Reviews for a Product](/api/rest-api/shop/product-reviews/get-product-reviews) — a product's reviews, approved only by default
- [Create a Product Review](/api/rest-api/shop/product-reviews/create-product-review) — submit a review; it starts as pending
- [Get the Customer Profile](/api/rest-api/shop/customers/get-customer-profile) — read the authenticated customer's account details
