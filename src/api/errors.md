# Status Codes

How the API reports failures. The two transports signal errors differently — REST uses the HTTP status, GraphQL always returns `200` and puts the failure in `errors[]` — but both draw from the same set of conditions below.

## REST vs GraphQL Error Shape

**REST** — the HTTP status carries the outcome; the body carries the message.

```
HTTP/1.1 422 Unprocessable Entity
Content-Type: application/json

{ "detail": "The email field is required.", "status": 422 }
```

Branch on the **status code**, not on the message text (messages are localised and may change).

**GraphQL** — the HTTP status is almost always `200`. A failed operation returns its field as `null` and the reason in a top-level `errors[]` array.

```json
{
  "data": { "placeOrderCart": null },
  "errors": [
    { "message": "Please select a payment method." }
  ]
}
```

A partial success is possible: some fields resolve while `errors[]` lists what did not. Always check `errors[]` even when `data` is present.

## Status Codes

| Status | Meaning | Typical cause | What to do |
|--------|---------|---------------|------------|
| `200` | OK | Success (GraphQL: also check `errors[]`) | — |
| `201` | Created | Resource created (register, place order, add address) | — |
| `204` | No Content | Deleted successfully | — |
| `400` | Bad Request | Missing or invalid input, or a refused add to cart or quantity update (missing options, not enough stock) | Fix the request body |
| `401` | Unauthorized | Missing, invalid or expired credential | Read the `error` code: refresh on `access_token_expired`, otherwise sign in again — see [Authentication](/api/authentication#reading-a-401-or-403) |
| `403` | Forbidden | Authenticated but not allowed (wrong owner, missing permission) | Use the right account/token |
| `404` | Not Found | The record does not exist or has no owner, or a guest cart token asks for a record it does not hold | Verify the id |
| `409` | Conflict | An admin draft cart step out of order (an empty cart, or an address, shipping method or payment method missing when placing the order), an attribute or option that is still in use, or an API token that is already revoked | Complete the missing step, or stop retrying |
| `422` | Unprocessable Entity | Validation failed, an empty cart at checkout, a missing or invalid checkout address, shipping method or payment method, or an unmet minimum order amount | Correct the fields, or complete the missing checkout step |
| `429` | Too Many Requests | Rate limit exceeded | Back off — see [Rate Limiting](/api/rate-limiting) |
| `500` | Server Error | Unexpected server fault | Retry; report if it persists |

GraphQL maps the same conditions into `errors[]` (there is no HTTP `422`/`404` over GraphQL — the message identifies the cause).

## Reading a 401

A `401` is not one condition. The body carries a machine-readable code — in `error` on REST, in `extensions.code` on GraphQL — and the code decides what the client should do. **Branch on the code, never on the message text**, which is localised.

| Code | What to do |
|---|---|
| `access_token_expired` | Exchange the refresh token, then retry the request |
| `unauthenticated` | No usable token, a revoked session, or another channel's token — sign in again |
| `refresh_token_invalid` | The refresh token is spent or expired — sign in again |
| `api_token_expired` / `api_token_revoked` | Create a new admin API token; these have no refresh |
| `missing_key` | The `X-STOREFRONT-KEY` header did not arrive |
| `invalid_credentials` | Wrong email or password at login |

Retrying with the same credential only helps for `access_token_expired`, and only after a refresh. The full table, with the `403` codes beside it, is on [Authentication](/api/authentication#reading-a-401-or-403).

## Common Conditions

| Condition | REST | GraphQL |
|-----------|------|---------|
| No storefront key, or a wrong one | `401 missing_key` / `403 invalid_key` | The same key check, before the operation runs |
| Not signed in for a customer action | `401 unauthenticated` | `errors[]` with `extensions.code: unauthenticated` |
| Accessing another customer's resource | `403` | `errors[]` |
| Resource does not exist | `404` | `errors[]` |
| Expired access token | `401 access_token_expired` | `errors[]` with `extensions.code: access_token_expired` |
| Unknown `X-CHANNEL` | `400 invalid_channel` | The same check, before the operation runs |
| Validation failure | `422` | `errors[]` with the field message |
| Storefront cart empty at checkout | `422` | `errors[]` |
| Storefront checkout step out of order (no address, shipping method or payment method) | `422` | `errors[]` |
| Admin draft cart step out of order, including an empty cart | `409` | `errors[]` |
| Refused add to cart or quantity update (missing options, not enough stock) | `400` | `errors[]` |
| Suspended or inactive account, or guest checkout not allowed on the cart | `403` | `errors[]` |

## Handling Pattern

1. **REST:** switch on the status code. `2xx` → success; `401` → read the `error` code, then refresh or sign in again; `403`/`404` → surface "not available"; `409`/`422` → show the body message to the user; `429` → wait for `Retry-After`; `5xx` → retry.
2. **GraphQL:** treat any non-empty `errors[]` as a failure even on `200`; read `errors[0].message` for the reason; do not rely on `data` being null.
