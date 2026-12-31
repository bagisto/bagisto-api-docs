---
outline: false
examples:
  - id: checkout-message
    title: Generate the Checkout Success Message for a Placed Order
    description: Read the AI-written thank-you message for an order the bearer token placed, once the checkout has returned an order id.
    request: |
      curl -X GET "http://localhost/api/shop/checkout-messages/42" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <cartToken>"
    response: |
      HTTP/1.1 200 OK

      {
        "message": "Thank you, Jane — your order #42 is on its way. We will email you as soon as it ships."
      }
    commonErrors:
      - error: 404 Not Found
        cause: No order with this id exists, or a guest cart token is asking for an order it did not place
        solution: Use the order id the checkout returned, with the same token that placed it
      - error: 403 Forbidden
        cause: A signed-in customer asked for another customer's order
        solution: Use an order id from this customer's own orders
      - error: 401 Unauthorized
        cause: The X-STOREFRONT-KEY header is missing, or no bearer token was sent
        solution: Send the storefront key, and the cart token the order was placed with or the customer's token
      - error: 403 Forbidden
        cause: The storefront key is invalid or inactive, or the bearer may not act on this record
        solution: Send a valid storefront key for this channel
      - error: 429 Too Many Requests
        cause: More than ten requests from this IP address in a minute — each one is a paid Magic AI request
        solution: Wait the seconds the message names, and cache the message client-side rather than refetching it

  - id: checkout-message-disabled
    title: Read the Message When the Feature Is Off
    description: The call answers 200 with a null message rather than failing when Magic AI checkout messages are disabled or generation fails.
    request: |
      curl -X GET "http://localhost/api/shop/checkout-messages/42" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <cartToken>"
    response: |
      HTTP/1.1 200 OK

      {
        "message": null
      }

---

# Generate the Checkout Success Message for a Placed Order

Returns the AI-generated checkout success message for an order placed with the bearer token — the thank-you text a storefront shows on its order-confirmation screen.

The message is **generated on demand**, so placing an order never waits on Magic AI. Call this once the checkout has returned an order id, and show your own static copy while it is loading or when it comes back `null`.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/checkout-messages/{order_id}` | GET |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `order_id` | integer | Yes | The numeric order id the checkout returned — `orderId` from [Place the Order](/api/rest-api/shop/checkout/place-order) or from [Confirm a Payment and Return Its Order](/api/rest-api/shop/checkout/confirm-payment). Not the order's increment id. |

The route accepts digits only, so a non-numeric id does not reach the operation at all.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | The bearer token the order was placed with — the guest cart's own token, or the customer's token. |
| `Accept` | No | `application/json` |

The operation also declares the optional `X-Locale`, `X-Channel` and `X-Currency` headers that every storefront operation declares.

## Response Fields

`200 OK`, with a single field. Null values are not stripped, so `message` is always present.

| Field | Type | Description |
|-------|------|-------------|
| `message` | string \| null | The generated success message, or `null` when generation is off or failed. |

The body carries nothing else — no order id, no status. Pair it with the order id you already hold.

## When the Message Is Null

`null` is the normal fallback, not an error, and comes back with a `200`. It happens when:

- Magic AI is disabled for the store (`magic_ai.general.settings.enabled`), or
- the Magic AI checkout-message feature is disabled (`magic_ai.storefront_features.checkout_message.enabled`), or
- the generation request failed, which is reported to the store's logs rather than to the client.

A client needs one code path for all three: show static copy. Nothing distinguishes a disabled feature from a failed generation in the response.

## Whose Order It Is

The order must have been placed with the bearer token that asks for the message:

- With a **guest cart token**, the order's cart must be that token's cart.
- With a **customer token**, the order's customer must be that token's customer.

A signed-in customer asking for another customer's order answers `403`. A guest cart token asking for an order it does not hold, or an id that exists for nobody, answers `404` with the problem document naming the id: *"Customer order with ID "42" not found"*. A guest token is free to obtain, so a `403` would tell anyone which ids exist.

## Rate Limit

Each call is a paid Magic AI request, so the operation allows **ten attempts a minute per IP address**. Beyond that it answers `429` with *"Too many attempts. Please try again in :seconds seconds."*, the message naming the seconds to wait.

The limit is keyed on the caller's IP address alone — not on the order or the token — so it is shared by every order and every shopper behind that address. Fetch the message once per order and cache it client-side; the message is generated afresh on each call and is not stored with the order.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `401` | The storefront key is missing, or no bearer token was sent. |
| `403` | The storefront key is invalid or inactive, or the bearer may not act on this record. |
| `404` | No order with this id was placed with the bearer token. |
| `429` | Too many requests. |

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Customer order with ID \"42\" not found"
}
```

There is no `400` or `422` on this operation: the only input is the order id, and a non-numeric one never matches the route.

## Related Resources

- [Place the Order](/api/rest-api/shop/checkout/place-order) — where the order id comes from for an on-site payment
- [Confirm a Payment and Return Its Order](/api/rest-api/shop/checkout/confirm-payment) — where it comes from for an online one
- [List the Customer's Orders](/api/rest-api/shop/customer-orders/get-customer-orders) — the order itself
- [Generate the Checkout Success Message for a Placed Order](/api/graphql-api/shop/queries/get-checkout-message) — the same operation over GraphQL
- [Checkout Workflow](/api/workflows/shop/checkout) — the whole sequence end to end
