---
outline: false
examples:
  - id: translate-product-review
    title: Translate an Approved Product Review
    description: Translate the comment of an approved review into the locale the request runs in. Needs the storefront key only.
    request: |
      curl -X GET "http://localhost/api/shop/products/126/reviews/40/translation" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "X-Locale: fr"
    response: |
      HTTP/1.1 200 OK

      {
        "content": "Cuisson uniforme et nettoyage facile."
      }
    commonErrors:
      - error: 400 Bad Request
        cause: The review is still pending or has been disapproved
        solution: Translate only reviews that List Reviews for a Product returns.
      - error: 403 Forbidden
        cause: Magic AI, or the storefront review translation feature, is switched off in the admin panel
        solution: Enable both settings, or hide the translate control in the client.
      - error: 404 Not Found
        cause: No review carries that id, or it belongs to a different product
        solution: Pass a review_id that was returned for this product_id.
      - error: 429 Too Many Requests
        cause: More than ten translations from the same IP address within a minute
        solution: Cache each translation by review and locale, then retry after the seconds the message names.

---

# Translate an Approved Product Review

Returns the comment of one **approved** review translated into the locale the request runs in. It is
the API form of the "translate this review" control on the storefront product page, so a shopper can
read a review written in another language.

The answer is deliberately small: a single `content` field holding the translated comment. The
title, rating, author and timestamps are not repeated — keep those from
[List Reviews for a Product](/api/rest-api/shop/product-reviews/get-product-reviews) and swap only
the comment text.

Nothing is stored. Each call is a live Magic AI request, billed to the store's own provider account,
which is why the endpoint is gated on two settings and throttled per IP address. Cache the result in
the client, keyed by review and locale.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/products/{product_id}/reviews/{review_id}/translation` | GET |

## Authentication

The storefront key alone — approved reviews are public, so no customer Bearer token is needed or
read. See the [Authentication](/api/rest-api/authentication) page. The rate limit is keyed on the
caller's IP address rather than on a session, so every client behind one address shares the same
allowance.

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `product_id` | integer | Yes | Id of the product the review belongs to. A review of a different product is reported as not found. |
| `review_id` | integer | Yes | Id of the approved review whose comment to translate. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Accept` | No | `application/json` |
| `X-Locale` | No | **Picks the target language.** It must be one of the channel's locales; anything else falls back to the channel's default locale. |
| `X-Channel` | No | Channel code, which decides the set of locales `X-Locale` is checked against. |

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `content` | string \| null | The review comment translated into the current locale. |

## Target Locale

There is no query parameter for the language. The target is the locale the request runs in — the
channel's default locale, or the one `X-Locale` names — and what reaches the model is that locale's
**name** as the store records it, not its code: `fr` is sent as the language "French". A locale the
channel does not carry is ignored and the default is used instead, so a client that gets the original
language back should check that the locale is enabled on the channel.

Only the comment is translated. The review title is left alone.

## Magic AI Must Be Enabled

The endpoint is gated on **two** admin settings, and both have to be on:

| Setting | Configuration key |
|---------|-------------------|
| Magic AI itself | `magic_ai.general.settings.enabled` |
| Storefront review translation | `magic_ai.storefront_features.review_translation.enabled` |

With either one off the call answers `403` with the message `403 Forbidden`, whatever the review's
state — the check runs before the review is even looked up. Read the switch once at start-up rather
than discovering it per review, and hide the control when it is off:
[Get the Public Store Settings of the Current Channel](/api/rest-api/shop/store-config/) reports the
pair as a single `aiReviewTranslationEnabled` flag.

Which model performs the translation is a store setting too:
`magic_ai.storefront_features.review_translation.model`, falling back to the default text model of
the configured provider, with the API key stored against that provider. A model or provider the
installation cannot use is a server-side misconfiguration rather than a client error — see *Rate
Limit and Failures* below.

## Approved Reviews Only

The review must exist, must belong to `product_id`, and must be `approved`:

- an unknown id, or a review of another product, answers `404`;
- a `pending` or disapproved review answers `400`, with the message
  `No Review found, Be the first to review this product`.

A review that is not public therefore never leaks through this endpoint — but note that the two
cases use **different statuses** here, unlike
[Get a Single Product Review by ID](/api/rest-api/shop/product-reviews/get-product-review), where an
unapproved review is indistinguishable from an unknown one.

## Rate Limit and Failures

Two answers the operation does not declare are worth coding for, because the implementation produces
both:

- **`429 Too Many Requests`** — ten translations a minute per IP address. The message is
  `Too many attempts. Please try again in :seconds seconds.`, with the seconds filled in. Nothing
  was translated, so the same request can be retried once the wait has passed.
- **A server error** — when the Magic AI provider rejects or fails the request, the exception is
  logged and the call answers `500 Internal Server Error`. The operation's `400` description reads
  "Review is not approved or translation failed", but in the code only the not-approved case is a
  `400`. Treat a failure as transient: show the original comment and offer the control again later.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `400 Bad Request` | The review is not approved. |
| `401 Unauthorized` | `missing_key` — no `X-STOREFRONT-KEY` header. |
| `403 Forbidden` | Review translation is disabled, or `invalid_key` — the storefront key is invalid or inactive. |
| `404 Not Found` | No review with that id for this product. |

```json
{
  "type": "/errors/400",
  "title": "Bad Request",
  "status": 400,
  "detail": "No Review found, Be the first to review this product"
}
```

## Best Practices

- **Cache by review and locale** — the translation is recomputed on every call and paid for every
  time; the ten-a-minute allowance is spent quickly by a review list that translates on render.
- **Translate on demand, not in bulk** — a page of twenty reviews cannot be translated in one go
  within the allowance. Translate the one the shopper asks for.
- **Fall back to the original comment** — on `403`, `429` or a failure, render the untranslated text
  rather than an empty card.

## Related Resources

- [List Reviews for a Product](/api/rest-api/shop/product-reviews/get-product-reviews) — approved reviews, where `review_id` comes from
- [Get a Single Product Review by ID](/api/rest-api/shop/product-reviews/get-product-review) — the review itself, with title, rating and author
- [Translate an Approved Product Review](/api/graphql-api/shop/queries/get-product-review-translation) — the same operation over GraphQL
- [Product Reviews](/api/rest-api/shop/product-reviews/) — the menu overview
