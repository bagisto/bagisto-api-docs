---
outline: false
examples:
  - id: read-guest-confirmation
    title: Read a Guest Withdrawal Confirmation
    description: Read back a guest withdrawal declaration using its UUID and the email address used on the order. Takes the storefront key only — no customer token.
    request: |
      curl -X GET "http://localhost/api/shop/eu-withdrawals/guest/a1c2e3f4-6b7c-4d8e-9a0b-1c2d3e4f5a6b?email=guest@example.com" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      {
        "uuid": "a1c2e3f4-6b7c-4d8e-9a0b-1c2d3e4f5a6b",
        "orderIncrementId": "1000123",
        "status": "received",
        "receivedAt": "2026-07-20T09:30:00+00:00"
      }
    commonErrors:
      - error: 404 Not Found
        cause: The UUID is unknown, the declaration was not filed as a guest, the email does not match the order, EU withdrawal is switched off on the order's channel, or too many lookups were made for this UUID — all five answer alike
        solution: Check the UUID against the filing response or the confirmation email, and send the exact email address used on the guest order.
      - error: 422 Unprocessable Content
        cause: The uuid path segment is not a UUID, or email is missing or not a valid address
        solution: Send a well-formed UUID in the path and email on the query string.
      - error: 401 Unauthorized
        cause: missing_key — the X-STOREFRONT-KEY header is missing
        solution: Send the storefront key on every request.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.

---

# Read a Guest Withdrawal Confirmation

Read back a withdrawal declaration that was filed on a **guest** order. Ownership is proved the same way it was when the declaration was filed: by supplying something only the shopper has. Here that is the declaration's UUID in the path together with the email address used on the order, on the query string. Both are required, and the storefront key is the only credential — there is no customer token on this call.

This is the only EU-withdrawal read a guest can make. Logged-in customers have [List the Authenticated Customer's EU Right-of-Withdrawal Declarations](/api/rest-api/shop/eu-withdrawal/list-eu-withdrawals) and [Get One of the Customer's Withdrawal Declarations](/api/rest-api/shop/eu-withdrawal/view-eu-withdrawal), both of which resolve the owner from the bearer token; a guest has no token to resolve, so there is no guest list and no way to look a declaration up by order number. The UUID *is* the handle.

## How it pairs with filing

[File a Withdrawal Declaration as a Guest](/api/rest-api/shop/eu-withdrawal/create-guest-eu-withdrawal) is the only place a guest UUID comes from, and it hands it over twice:

1. **In the filing response.** `POST /api/shop/eu-withdrawals/guest` returns `uuid` on the declaration it creates. A storefront that files on the shopper's behalf should keep that value — it is what makes the receipt reachable later.
2. **In the confirmation email.** The durable-medium confirmation that filing triggers prints the UUID in the body, so a shopper who lost the page can still find it.

Filing is idempotent per order, so filing twice returns the same declaration and therefore the same UUID; there is no second identifier to reconcile.

A typical flow is: `POST /api/shop/eu-withdrawals/guest` to file → store `uuid` → `GET /api/shop/eu-withdrawals/guest/{uuid}?email=...` whenever the shopper revisits the receipt, to show the current `status`.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/eu-withdrawals/guest/{uuid}` | GET |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `uuid` | string | Yes | The declaration's UUID, as returned by `POST /api/shop/eu-withdrawals/guest` and printed in the confirmation email. Validated as a UUID before anything is looked up. |

The UUID is a random v4 value generated when the declaration is first recorded. It is not derived from the order, the email or the declaration's numeric `id`, so it cannot be guessed from any of them, and the numeric `id` is **not** accepted in its place.

## Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `email` | string | Yes | The email address used on the guest order. Compared against the order's own `customer_email`, case-insensitively and in constant time. Maximum 191 characters. |

`email` is the proof of ownership, not a filter — without it the call fails validation, and with the wrong value it answers `404` rather than saying the email was wrong.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Accept` | No | `application/json` |

There is **no `Authorization` header on this call**, and sending one changes nothing. `X-Locale`, `X-Channel` and `X-Currency` are declared on the operation, but none of the four fields returned is localised or channel-scoped.

## Response Fields

`200 OK`, with a four-field receipt — deliberately less than the authenticated view returns.

| Field | Type | Description |
|-------|------|-------------|
| `uuid` | string | The declaration's UUID, echoed back. |
| `orderIncrementId` | string | The order number the withdrawal applies to, read from the order rather than from the declaration. |
| `status` | string | `received`, `declined` or `refunded`. |
| `receivedAt` | string | When the declaration was received, ISO 8601, or `null`. |

There is no `id`, no `reasonText`, no `confirmationSentAt`, and nothing about the refund or the decline. A guest holding only a UUID and an email is given enough to confirm that the store received the notice and to see where it stands, and no more.

## How Long It Stays Readable

The declaration does not expire, and the UUID is not a time-limited token: there is no issued-at check and nothing marks a receipt as consumed, so the same UUID and email keep working indefinitely. Two things can still take it away.

- **The order has to still be there.** The lookup joins the declaration to its order and compares the email against it. If the order record is gone — after an approved GDPR deletion, for instance — the join fails and the receipt answers `404`.
- **EU withdrawal has to still be enabled on the order's channel.** The gate is re-read on every lookup, against the channel the order belongs to, not the channel the request is made against. Switching the feature off makes previously readable guest receipts answer `404` again.

That second point is worth noting because it does not hold for the authenticated reads, which keep returning declarations after the feature is switched off. A guest receipt is only readable while the feature is on.

## Rate Limiting

Lookups are limited to **five per minute for each combination of client IP address and UUID**. The limit exists because the email is the only secret protecting the receipt, and five attempts a minute makes guessing it impractical.

Exceeding it does **not** answer `429`. The provider raises the same not-found error it uses for a wrong email, so an exhausted limiter is indistinguishable from a bad lookup — a client that retries on `404` will keep the limiter saturated and never recover. Do not retry a `404` from this endpoint; wait a minute and try once.

The storefront key's own limit still applies on top, and that one does answer `429` with `rate_limit_exceeded`. See [Rate Limiting](/api/rate-limiting).

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | The receipt. |
| `401` | The `X-STOREFRONT-KEY` header is missing (`missing_key`). |
| `403` | The storefront key is invalid or inactive, or not allowed from this IP address (`invalid_key`). |
| `404` | Not found, or ownership could not be verified. |

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Withdrawal declaration not found."
}
```

The `404` is deliberately uniform. Every one of these produces exactly that body:

- no declaration carries this UUID
- a declaration carries it, but was filed by a logged-in customer rather than a guest
- the declaration has no order record
- the email does not match the order's email
- EU withdrawal is switched off on the order's channel
- the five-a-minute limit for this IP and UUID is exhausted

Nothing in the response says which, so a storefront cannot offer a more specific message than "we could not find that declaration — check the reference and the email address".

The spec does not declare a `422`, but a malformed request produces one before any lookup happens: a `uuid` segment that is not a UUID, or a missing, malformed or over-long `email`, fails validation and answers a problem document with `"status": 422`. Its `title` reads `"Bad Request"` rather than `"Unprocessable Content"`, so branch on `status`, not on `title`.

```json
{
  "type": "/errors/422",
  "title": "Bad Request",
  "status": 422,
  "detail": "The email field is required."
}
```

The practical difference is useful: a `422` means the request was wrong, and a `404` means the request was well-formed but matched nothing. Only the first is worth correcting and retrying immediately.

## Use Cases

- **A guest receipt page** — a storefront keeps the UUID from filing in the URL or in local storage, asks for the email, and renders `status` and `receivedAt`. Because no token is involved, the page works in a fresh browser session.
- **A "check my withdrawal" form** — accept the reference from the confirmation email plus the order email and call this once. Lookups are capped per UUID, so do not let the form retry.
- **Polling for an outcome** — `status` moves from `received` to `declined` or `refunded` when the store acts. Poll at most once a minute, well inside the limiter.

## Best Practices

- **Keep the UUID when you file.** The filing response is the only programmatic source; recovering it otherwise means asking the shopper to find the confirmation email.
- **Never retry a `404`.** It may be the limiter, and retrying keeps it exhausted. One attempt, then wait.
- **Do not put the email in the path or in a log.** It is a credential on this call, and it belongs on the query string of a server-side request rather than in anything that gets stored.
- **Treat `422` and `404` differently in the UI.** "Check the format of the reference" and "we could not find that declaration" are different messages to a shopper.

## Related Resources

- [File a Withdrawal Declaration as a Guest](/api/rest-api/shop/eu-withdrawal/create-guest-eu-withdrawal) — where the UUID comes from
- [File a Withdrawal Declaration as a Customer](/api/rest-api/shop/eu-withdrawal/create-eu-withdrawal) — file against one of the customer's own orders
- [Get One of the Customer's Withdrawal Declarations](/api/rest-api/shop/eu-withdrawal/view-eu-withdrawal) — the authenticated equivalent of this read, with the full field set
- [Check Whether EU Withdrawal Is Enabled](/api/rest-api/shop/eu-withdrawal/eu-withdrawal-status) — the setting that gates this lookup
- [EU Right of Withdrawal](/api/rest-api/shop/eu-withdrawal/) — the menu overview
