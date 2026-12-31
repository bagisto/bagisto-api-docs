---
outline: false
examples:
  - id: get-checkout-message
    title: Get the Checkout Success Message
    description: Read the AI-written thank-you message for an order the bearer token placed.
    query: |
      query CheckoutMessage($orderId: Int!) {
        checkoutMessage(orderId: $orderId) {
          message
        }
      }
    variables: |
      {
        "orderId": 42
      }
    response: |
      {
        "data": {
          "checkoutMessage": {
            "message": "Thank you, Jane — your order #42 is on its way. We will email you as soon as it ships."
          }
        }
      }
    commonErrors:
      - error: UNAUTHENTICATED
        cause: Missing or invalid bearer token
        solution: Send the cart token the order was placed with, or the customer's access token
      - error: NOT_FOUND
        cause: No order with this ID exists, or a guest cart token is asking for an order it did not place
        solution: Use the order ID the checkout returned, with the same token that placed it
      - error: You are not authorized to access this resource.
        cause: A signed-in customer asked for another customer's order
        solution: Use an order id from this customer's own orders

  - id: get-checkout-message-disabled
    title: Read the Message When the Feature Is Off
    description: The query answers null rather than failing when Magic AI checkout messages are disabled.
    query: |
      query CheckoutMessage($orderId: Int!) {
        checkoutMessage(orderId: $orderId) {
          message
        }
      }
    variables: |
      {
        "orderId": 42
      }
    response: |
      {
        "data": {
          "checkoutMessage": null
        }
      }
---

# Generate the Checkout Success Message for a Placed Order

## About

The `checkoutMessage` query returns the AI-generated checkout success message for an order placed with the bearer token — the thank-you text a storefront shows on its order-confirmation screen.

The message is **generated on demand**, so placing an order never waits on Magic AI. Call this query once the checkout has returned an order ID and show the result on the success screen; show your own static copy while it is still loading or when it comes back `null`.

The whole field is `null` when the Magic AI checkout-message feature is disabled or generation fails. That is not an error — handle `null` as the normal fallback path.

## Authentication

This query needs the storefront key and the bearer token the order was placed with — a **guest cart token** or a **customer access token**:

```
Authorization: Bearer <cartToken | accessToken>
X-STOREFRONT-KEY: <storefrontKey>
```

An order placed with another token is never read: a signed-in customer asking for another customer's order is refused with `You are not authorized to access this resource.`, and a guest cart token asking for an order it did not place answers not found. See [Authentication](/api/graphql-api/authentication).

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `orderId` | `Int!` | ✅ Yes | Numeric order ID returned by the checkout. Not an IRI. |

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier of the generated message. |
| `message` | `String` | The generated success message, or `null` when generation is off or failed. |

## Error Handling

### Order Not Placed with This Token

```json
{
  "errors": [
    {
      "message": "Not Found",
      "path": ["checkoutMessage"]
    }
  ]
}
```

### Unauthenticated Request

```json
{
  "errors": [
    {
      "message": "Authentication token is required",
      "path": ["checkoutMessage"]
    }
  ]
}
```

## Use Cases

- Show a personalised thank-you on the order-confirmation screen
- Fall back to static copy when the feature is off, without a second code path for errors
- Keep checkout latency flat by fetching the message after the order exists

## Notes

- **`orderId` is an `Int`, not an IRI.** Every other single-record query on this surface takes `id: ID!`; this one takes the numeric order ID the checkout returned.
- **Generated on demand.** Each call asks Magic AI again; it is not stored with the order.
- **Rate limited.** The matching REST operation documents a `429` for too many requests; the same limit applies here.

## Related Resources

- [Confirm a Payment and Return Its Order](/api/graphql-api/shop/mutations/confirm-payment) — where the order ID comes from for an online payment
- [Place an Order](/api/graphql-api/shop/mutations/place-order) — where it comes from for an offline one
- [Get a Customer Order](/api/graphql-api/shop/queries/get-customer-order) — the order itself
- [Checkout Workflow](/api/workflows/shop/checkout) — the whole sequence end to end
