---
outline: false
examples:
  - id: unsubscribe-newsletter
    title: Unsubscribe Using a Newsletter Token
    description: Remove a newsletter subscription using the opaque token from the store's email. No customer token is involved.
    request: |
      curl -X POST "http://localhost/api/shop/newsletters/unsubscribe" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -d '{
          "token": "9f2c1b7ae4d85c3f61b0a7d9e2c4f810"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "message": "You have successfully unsubscribed to our newsletter."
      }
    commonErrors:
      - error: 400 Bad Request
        cause: No token in the body, or a token that is not a string of at most 255 characters
        solution: Post the token as a string under the key token.
      - error: 401 Unauthorized
        cause: missing_key — the X-STOREFRONT-KEY header was not sent
        solution: Send a valid storefront API key for this channel.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.
      - error: Success for a token that unsubscribed nothing
        cause: The token is unknown, or the subscription was already removed
        solution: Expected behaviour, not an error — the answer is deliberately the same either way.

---

# Unsubscribe Using a Newsletter Token

Removes a newsletter subscription. The token in the body is the only thing that identifies it: it is
the opaque value the store put in the unsubscribe link of its subscription email, carried against the
subscriber's row.

This is the counterpart to [Subscribe the Authenticated Customer to the Newsletter](/api/rest-api/shop/newsletter/subscribe),
and it is what an unsubscribe landing page posts after reading the token out of the link the shopper
followed. There is no endpoint that looks a token up by email address, and no re-subscribe call —
an address that wants back in subscribes again from scratch.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/newsletters/unsubscribe` | POST |

## Authentication

**The call is not authenticated as a customer.** It takes the storefront key and nothing else: no
Bearer token is required, and one sent anyway is not read. The token is the credential, which is what
lets a shopper unsubscribe from an email client without signing in — and the reason the answer never
reveals whether a token matched. See the [Authentication](/api/rest-api/authentication) page.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Accept` | No | `application/json` |
| `X-Locale` | No | Picks the language of `message`. It must be one of the channel's locales; anything else falls back to the channel's default locale. |

## Request Body

```json
{
  "token": "9f2c1b7ae4d85c3f61b0a7d9e2c4f810"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `token` | string | Yes | The opaque unsubscribe token from the newsletter email. At most 255 characters. |

Send the token **in the body**: that is what the operation declares, and a request with an empty body
is a validation failure rather than a no-op. The processor does fall back to any `token` on the
request input when the body carries none, so a query-string value may well be picked up — but it is
not part of the contract, and a token on a URL is a token in a log.

## Where the Token Comes From

Every row in the subscribers list carries its own token, generated when the address subscribed. The
store's subscription confirmation email renders the unsubscribe link from it, so the token reaches the
shopper by email and nowhere else — it is not returned by
[Subscribe the Authenticated Customer to the Newsletter](/api/rest-api/shop/newsletter/subscribe) and no storefront endpoint
reads it back.

A client therefore only ever has a token because the shopper arrived with one, typically on a landing
page the link points at. Read it from the URL, post it here, and show `message`.

## Response Fields

`201 Created` — the operation is a POST that API Platform answers as a creation, even though its
effect is a deletion. The body is the same pair the subscribe call returns.

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true` whenever the request was well formed. It does **not** report whether a subscription was found. |
| `message` | string | Human-readable confirmation — `You have successfully unsubscribed to our newsletter.` in English, translated for the request locale. |

## Unknown Tokens and Repeat Calls

The subscription is **deleted**, not flagged — the row leaves the subscribers list, so the same
address can subscribe again later and the old token stops working.

Deleting a row that is not there is not an error, so:

- an **unknown or expired token** answers `201` with the same `success: true` and the same message as a
  real unsubscribe;
- **calling twice** with the same token is safe — the operation is idempotent, and the second call
  reports success exactly as the first did.

Neither case is distinguishable from a successful removal, by design: an unsubscribe endpoint that
answered differently for a valid token would let anyone test whether a token, and therefore a
subscriber, exists. A client cannot confirm the outcome, so show the message and nothing stronger —
"you have been unsubscribed" rather than "we found and removed your subscription".

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `400 Bad Request` | The token is missing or invalid — absent, not a string, or longer than 255 characters. The message is the validator's own, e.g. `The token field is required.` |
| `401 Unauthorized` | `missing_key` — no `X-STOREFRONT-KEY` header. |
| `403 Forbidden` | `invalid_key` — the storefront key is invalid or inactive, or not allowed from this IP address. |
| `422 Unprocessable Content` | Validation error raised by the serialization layer before the processor runs — a body that cannot be read as the declared shape at all. |

A missing `token` is reported as `400` by the processor's own validation; `422` comes from the layer
above it. A client should treat both as "the body was wrong" rather than branching on which arrived.

## Best Practices

- **Do not put the token in a query string or a log** — it authorises the removal on its own, so treat
  it like a one-time credential and keep it out of URLs you store.
- **Do not ask the shopper to confirm against the server** — there is no lookup that tells you whether
  a token is live, so a "are you sure?" step has to be local.
- **Accept that the result is opaque** — `success: true` means the request was understood, not that
  anything was deleted.

## Related Resources

- [Subscribe the Authenticated Customer to the Newsletter](/api/rest-api/shop/newsletter/subscribe) — the subscription this call removes
- [Unsubscribe Using a Newsletter Token](/api/graphql-api/shop/mutations/unsubscribe-newsletter) — the same operation over GraphQL
- [Newsletter](/api/rest-api/shop/newsletter/) — the menu overview
