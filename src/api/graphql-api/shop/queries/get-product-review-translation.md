---
outline: false
examples:
  - id: translate-product-review
    title: Translate a Review into the Current Locale
    description: Translate the comment of an approved review of a product into the locale the request runs in.
    query: |
      query shopAccountReviewTranslation($productId: Int!, $reviewId: Int!) {
        productReviewTranslation(productId: $productId, reviewId: $reviewId) {
          content
        }
      }
    variables: |
      {
        "productId": 2,
        "reviewId": 1
      }
    response: |
      {
        "data": {
          "productReviewTranslation": {
            "content": "Cette veste est incroyablement chaude et confortable. J'adore la porter les jours de froid."
          }
        }
      }
    commonErrors:
      - error: 403 Forbidden
        cause: Magic AI or storefront review translation is disabled in the admin configuration
        solution: Enable both Magic AI and the storefront review translation feature before calling this query
      - error: No Review found, Be the first to review this product
        cause: The review does not exist, belongs to another product, or is not approved
        solution: Pass a reviewId that productReviews returned for this productId
      - error: Too many attempts
        cause: More than ten translations were requested from the same IP address within a minute
        solution: Cache the translation and retry after the number of seconds the message names
      - error: 500 Internal Server Error
        cause: The Magic AI provider rejected or failed the translation request
        solution: Fall back to the untranslated comment and retry later
---

# Translate an Approved Product Review

## About

The `productReviewTranslation` query translates the comment of one approved review into the locale
the request runs in. It is the API form of the "translate this review" control on the storefront
product page: the shopper reads a review written in another language without leaving the page.

The type it returns is deliberately small. **It is the translated comment, not a copy of the
review** — `ProductReviewTranslation` declares `content` and nothing else usable, so the title,
rating, author and timestamps still come from
[Get a Single Product Review by ID](/api/graphql-api/shop/queries/get-product-review) or
[Get Product Reviews](/api/graphql-api/shop/queries/get-product-reviews). Render the translated
`content` in place of the original `comment` and keep the rest of the card as it was.

Two arguments identify the review, and both are checked: the review must exist, must belong to
`productId`, and must be `approved`. A pending or disapproved review is reported as not found, the
same answer an unknown review gives, so the state of a review that is not public never leaks.

Each call is a paid Magic AI request, so the query is **rate limited to ten translations per minute
per IP address** and the result is not cached for you. Cache it in the client, keyed by review and
locale.

## Target Locale

The target language is the locale the request runs in — the channel's default locale, or the one the
`X-Locale` header names. There is no argument for it. Send `X-Locale` to choose the language
explicitly; see the [GraphQL Introduction](/api/graphql-api/introduction) for how the per-request
headers resolve.

## Magic AI Must Be Enabled

The query is gated on **two** admin settings, and both have to be on:

- Magic AI itself (**Configure → Magic AI → General → Enabled**)
- the storefront review translation feature (**Configure → Magic AI → Storefront Features → Review Translation**)

With either one off, the query fails with **"403 Forbidden"** in `errors[]` — the feature has been
turned off on the admin side, so there is nothing a client can do but hide the control. Check the
setting once at start-up rather than discovering it per review.

## Authentication

This query needs the storefront key only — no customer token, because approved reviews are public:

```
X-STOREFRONT-KEY: <storefrontKey>
```

See the [Authentication](/api/graphql-api/authentication) page. The rate limit is keyed on the
caller's IP address, not on a session, so every client behind one address shares the ten calls a
minute.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `productId` | `Int!` | ✅ Yes | Numeric ID of the product the review belongs to. |
| `reviewId` | `Int!` | ✅ Yes | Numeric ID of the approved review to translate. |

Both are plain integers, not IRIs. A review whose product is not `productId` is treated as not
found, so the pair has to match.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `content` | `String` | The review comment translated into the current locale. |

`ProductReviewTranslation` also declares `id: ID!`, because the schema's `Node` interface requires
it, but the operation builds its answer from a translation object that carries no identifier —
select `content` only.

## Error Handling

### Translation Disabled

```json
{
  "errors": [
    {
      "message": "403 Forbidden",
      "path": ["productReviewTranslation"]
    }
  ]
}
```

### Review Not Found, or Not Approved

```json
{
  "errors": [
    {
      "message": "No Review found, Be the first to review this product",
      "path": ["productReviewTranslation"]
    }
  ]
}
```

The same message covers an unknown review, a review of a different product, and a review that is
still `pending` or has been disapproved.

### Rate Limit Reached

```json
{
  "errors": [
    {
      "message": "Too many attempts. Please try again in 37 seconds.",
      "path": ["productReviewTranslation"]
    }
  ]
}
```

Ten translations a minute per IP address. The message names the seconds left; wait that long before
retrying.

### Translation Failed

```json
{
  "errors": [
    {
      "message": "500 Internal Server Error",
      "path": ["productReviewTranslation"]
    }
  ]
}
```

The Magic AI provider rejected or failed the request. Show the original comment and offer the
control again later.

## Related Resources

- [Get a Single Product Review by ID](/api/graphql-api/shop/queries/get-product-review) — the review itself, with title, rating and author
- [Get Product Reviews](/api/graphql-api/shop/queries/get-product-reviews) — approved reviews of a product, where the review IDs come from
- [Get Product](/api/graphql-api/shop/queries/get-product) — the product the review belongs to
- [GraphQL Introduction](/api/graphql-api/introduction) — the `X-Locale` header that picks the target language
