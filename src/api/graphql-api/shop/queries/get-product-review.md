---
outline: false
examples:
  - id: get-product-review
    title: Get One Approved Product Review
    description: Read a single approved review by its IRI, with its rating, author and attachments.
    query: |
      query productReview($id: ID!) {
        productReview(id: $id) {
          id
          _id
          name
          title
          rating
          comment
          status
          customerImageUrl
          attachments
          createdAt
          updatedAt
        }
      }
    variables: |
      {
        "id": "/api/shop/reviews/1"
      }
    response: |
      {
        "data": {
          "productReview": {
            "id": "/api/shop/reviews/1",
            "_id": 1,
            "name": "Tom Smith",
            "title": "Incredible Product!",
            "rating": 5,
            "comment": "This jacket is incredibly warm and comfortable. I love wearing it on cold days or when I'm going for a hike.",
            "status": "approved",
            "customerImageUrl": "http://localhost:8000/storage/customer/1/avatar.webp",
            "attachments": "[{\"type\":\"image\",\"url\":\"http://localhost:8000/storage/review/1/jacket-front.webp\"}]",
            "createdAt": "2023-11-16T12:23:20+05:30",
            "updatedAt": "2023-12-01T10:44:45+05:30"
          }
        }
      }
    commonErrors:
      - error: Product review not found
        cause: The review does not exist, or is pending or disapproved
        solution: Use a review ID that productReviews returned
      - error: Invalid ID format
        cause: The id is neither a numeric ID nor a review IRI
        solution: Pass `1` or `/api/shop/reviews/1`
      - error: invalid_key
        cause: Missing, unknown or inactive storefront key
        solution: Send a valid `X-STOREFRONT-KEY` header on every operation
---

# Get a Single Product Review by ID

While **Censor Reviewer Name** is on (Configuration → Catalog → Products → Review; core's default), the reviewer's name comes back censored as the storefront shows it, so `John Doe` becomes `J*** D**`. The review's own author still sees their name in full.

## About

The `productReview` query returns one **approved** product review. It is the single-row companion to
[Get Product Reviews](/api/graphql-api/shop/queries/get-product-reviews), for the case where a client
already holds a review ID — a permalink to a review, a "most helpful review" slot, or a card the
shopper opened from a list.

Only approved reviews are reachable. A review that is still `pending`, or one an administrator
disapproved, is reported as not found — the same answer an unknown ID gives, so a review that is not
public cannot be told apart from one that does not exist. A review the signed-in customer wrote
themselves is read through
[Get Customer Review](/api/graphql-api/shop/queries/get-customer-review) instead, which is scoped to
the author and is not restricted to approved rows.

One field catches people out: **`status` is a `String`, not a Boolean.** It carries values such as
`approved` and `pending`. On this query it is always `approved`, since nothing else is returned, but
the type is the same `String!` the rest of the review API uses.

## Authentication

This query needs the storefront key only — approved reviews are public, so no customer token is
required:

```
X-STOREFRONT-KEY: <storefrontKey>
```

See the [Authentication](/api/graphql-api/authentication) page.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `ID!` | ✅ Yes | Identifier of the review — the numeric ID (`1`) or the IRI form (`/api/shop/reviews/1`). |

Both forms are accepted, as described on the [Identifiers](/api/graphql-api/identifiers) page. An
unknown ID is reported as an error, not as `null`.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI of the review, e.g. `/api/shop/reviews/1`. |
| `_id` | `Int!` | Numeric review ID. |
| `name` | `String!` | Display name of the reviewer. |
| `title` | `String!` | Review headline. |
| `rating` | `Int!` | Star rating, 1 to 5. |
| `comment` | `String` | The review body. |
| `status` | `String!` | Review status — `approved` on every row this query returns. |
| `customerImageUrl` | `String` | URL of the reviewer's profile picture, or `null` for a guest review or a customer without one. |
| `attachments` | `String` | JSON-encoded array of the images the reviewer uploaded, each `{ "type": …, "url": … }`, or `null` when there are none. |
| `createdAt` | `String` | When the review was submitted. |
| `updatedAt` | `String` | When the review was last changed. |

Those eleven fields are everything `ProductReview` declares. In particular there is **no product
object on this type** — the review does not carry the product it belongs to, so keep the product ID
from whatever listed the review and read the product through
[Get Product](/api/graphql-api/shop/queries/get-product).

`attachments` is a JSON **string**, not a list: parse it in the client before rendering the images.

### Reviewer Name Censoring

When the store turns on reviewer-name censoring (**Configure → Catalog → Products → Review →
Censoring Reviewer Name**), `name` comes back masked — `Tom Smith` is served as `T** S****`. The one
exception is the review's own author: a signed-in customer reading their own review sees the name in
full. Treat `name` as display text and never as an identity.

## Error Handling

### Review Not Found, Pending or Disapproved

```json
{
  "errors": [
    {
      "message": "Product review with ID \"999\" not found",
      "path": ["productReview"]
    }
  ]
}
```

### Invalid Identifier

```json
{
  "errors": [
    {
      "message": "Invalid ID format. Expected IRI format like \"/api/shop/reviews/1\" or numeric ID",
      "path": ["productReview"]
    }
  ]
}
```

### Missing Identifier

An empty `id` is refused before the lookup runs, with **"Product review ID is required"**.

## Related Resources

- [Get Product Reviews](/api/graphql-api/shop/queries/get-product-reviews) — approved reviews, filtered by product and rating
- [Translate an Approved Product Review](/api/graphql-api/shop/queries/get-product-review-translation) — the same review's comment in the current locale
- [Get Customer Review](/api/graphql-api/shop/queries/get-customer-review) — a review the signed-in customer wrote, approved or not
- [Get Customer Reviews](/api/graphql-api/shop/queries/get-customer-reviews) — every review the signed-in customer wrote
- [Create Product Review](/api/graphql-api/shop/mutations/create-product-review) — submit a review, which starts as `pending`
- [Get Product](/api/graphql-api/shop/queries/get-product) — the product the review was written for
