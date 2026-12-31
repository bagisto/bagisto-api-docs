---
outline: false
examples:
  - id: confirm-payment-by-reference
    title: Confirm a Payment by Reference
    description: Read the order a gateway return placed, using the reference the payment was started with.
    query: |
      mutation ConfirmPayment($input: confirmPaymentCartInput!) {
        confirmPaymentCart(input: $input) {
          cart {
            success
            cartId
            orderId
            orderIncrementId
            status
            paymentStatus
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "reference": "12"
        }
      }
    response: |
      {
        "data": {
          "confirmPaymentCart": {
            "cart": {
              "success": true,
              "cartId": 12,
              "orderId": "42",
              "orderIncrementId": "42",
              "status": "processing",
              "paymentStatus": "success",
              "message": "Payment confirmed and order placed."
            }
          }
        }
      }
    commonErrors:
      - error: Payment reference required
        cause: A redirect or form method was used and no `reference` was sent
        solution: Send the `reference` `initiatePaymentCart` returned
      - error: Payment needs no confirmation
        cause: The cart's payment method is offline, so there is nothing to confirm
        solution: Place the order with `placeOrder` instead
      - error: Payment could not be verified
        cause: The Razorpay signature, order or payment, or the PayPal order, did not verify against the gateway
        solution: Send exactly the values the gateway's checkout returned, unaltered

  - id: confirm-payment-pending
    title: Read a Payment That Has Not Completed
    description: The same call before the gateway return has placed the order — no order exists yet.
    query: |
      mutation ConfirmPayment($input: confirmPaymentCartInput!) {
        confirmPaymentCart(input: $input) {
          cart {
            success
            cartId
            orderId
            orderIncrementId
            status
            paymentStatus
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "reference": "12"
        }
      }
    response: |
      {
        "data": {
          "confirmPaymentCart": {
            "cart": {
              "success": false,
              "cartId": 12,
              "orderId": null,
              "orderIncrementId": null,
              "status": null,
              "paymentStatus": "pending",
              "message": "The payment has not been completed yet. No order has been placed."
            }
          }
        }
      }

  - id: confirm-payment-razorpay
    title: Confirm a Razorpay Payment
    description: Place the order after Razorpay checkout, sending the three values its response carries.
    query: |
      mutation ConfirmPayment($input: confirmPaymentCartInput!) {
        confirmPaymentCart(input: $input) {
          cart {
            success
            orderId
            orderIncrementId
            status
            paymentStatus
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "razorpayOrderId": "order_P9xYz",
          "razorpayPaymentId": "pay_P9xYzAbC",
          "razorpaySignature": "7f3c1a9b2d4e6f8a0c2e4b6d8f0a2c4e6b8d0f2a4c6e8b0d2f4a6c8e0b2d4f6a"
        }
      }
    response: |
      {
        "data": {
          "confirmPaymentCart": {
            "cart": {
              "success": true,
              "orderId": "43",
              "orderIncrementId": "43",
              "status": "processing",
              "paymentStatus": "success",
              "message": "Payment confirmed and order placed."
            }
          }
        }
      }

  - id: confirm-payment-paypal-smart-button
    title: Confirm a PayPal Smart Button Payment
    description: Capture the approved PayPal order and place the store order.
    query: |
      mutation ConfirmPayment($input: confirmPaymentCartInput!) {
        confirmPaymentCart(input: $input) {
          cart {
            success
            orderId
            status
            paymentStatus
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "paypalOrderId": "5O190127TN364715T"
        }
      }
    response: |
      {
        "data": {
          "confirmPaymentCart": {
            "cart": {
              "success": true,
              "orderId": "44",
              "status": "processing",
              "paymentStatus": "success",
              "message": "Payment confirmed and order placed."
            }
          }
        }
      }
---

# Confirm a Payment and Return Its Order

## About

The `confirmPaymentCart` mutation returns the order of a payment started with [`initiatePaymentCart`](/api/graphql-api/shop/mutations/initiate-payment), for the cart of the bearer token — and, for Razorpay and PayPal Smart Button, places that order after verifying the payment with the gateway.

**The package sends no webhooks.** This mutation is how a headless client learns whether a payment succeeded. What to send depends on how the payment was started:

| Payment methods | What to send | What happens |
|---|---|---|
| `stripe`, `phonepe`, `payglocal`, `payu`, `paypal_standard` | `reference` | The gateway's own return places the order; this call reads it. `paymentStatus` is `success` once it exists, `pending` while it does not. |
| `stripe` | `sessionId` | Verifies the Stripe Checkout Session and places the order when neither the webhook nor the return did. |
| `razorpay` | `razorpayOrderId`, `razorpayPaymentId`, `razorpaySignature` | All three are verified against Razorpay before the order is placed, paid and invoiced. |
| `paypal_smart_button` | `paypalOrderId` | The PayPal order must belong to this cart and total; it is captured and the order is placed, paid and invoiced. |

**Nothing the app reports is trusted** — every value is verified against the gateway before an order is placed.

**Repeatable.** Once an order exists for the cart, every call returns it and no second order is placed. A PayPal Standard order is placed when PayPal returns the customer but stays `paymentStatus: pending` until PayPal's IPN records the payment, so repeat the call until it reports success.

## Authentication

This mutation needs the storefront key and a bearer token — the **cart token** of a guest cart, or a **customer access token**:

```
Authorization: Bearer <cartToken | accessToken>
X-STOREFRONT-KEY: <storefrontKey>
```

A customer access token is short-lived. A gateway round trip can easily outlast it, so refresh the token before confirming rather than after a failure; see [Authentication](/api/graphql-api/authentication).

## Arguments

Every argument is a field of `confirmPaymentCartInput`, passed under `input`. Send the set that matches the payment method — none of them is required by the schema, but a call that sends nothing usable is refused.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `reference` | `String` | No | The reference `initiatePaymentCart` returned. |
| `sessionId` | `String` | No | Stripe only: the Stripe Checkout Session ID returned when the payment was started. |
| `razorpayOrderId` | `String` | No | Razorpay only: `razorpay_order_id` from the Razorpay checkout response. |
| `razorpayPaymentId` | `String` | No | Razorpay only: `razorpay_payment_id` from the Razorpay checkout response. |
| `razorpaySignature` | `String` | No | Razorpay only: `razorpay_signature` from the Razorpay checkout response. |
| `paypalOrderId` | `String` | No | PayPal Smart Button only: the PayPal order ID the customer approved. |
| `clientMutationId` | `String` | No | Echoed back unchanged, for clients that correlate mutations. |

## Possible Returns

The payload answers under **`cart`**, of type `confirmPaymentCartPayloadData`.

| Field | Type | Description |
|-------|------|-------------|
| `success` | `Boolean!` | `true` when an order exists for the cart; `false` while the payment is still pending. |
| `cartId` | `Int` | Numeric ID of the cart the payment belongs to. |
| `_id` | `Int` | Same numeric identifier, in the form every resource exposes. |
| `id` | `ID!` | IRI identifier of the confirmation. |
| `orderId` | `String` | Numeric ID of the placed order, as a string, or `null` while none exists. |
| `orderIncrementId` | `String` | The order's increment ID — the number shown to the customer — or `null`. |
| `status` | `String` | The order's status, such as `processing`, or `null` while no order exists. |
| `paymentStatus` | `String` | `success` once the order exists and the payment is recorded, `pending` while it does not. |
| `message` | `String!` | `Payment confirmed and order placed.` or `The payment has not been completed yet. No order has been placed.` |

Note that `status` here is the order's own status and is a `String`, not a flag.

## Error Handling

### Reference Missing

```json
{
  "errors": [
    {
      "message": "Send the reference returned when the payment was started.",
      "path": ["confirmPaymentCart"]
    }
  ]
}
```

### Nothing to Confirm

```json
{
  "errors": [
    {
      "message": "The selected payment method needs no confirmation.",
      "path": ["confirmPaymentCart"]
    }
  ]
}
```

### Razorpay Values Missing

```json
{
  "errors": [
    {
      "message": "The Razorpay order id, payment id and signature are required.",
      "path": ["confirmPaymentCart"]
    }
  ]
}
```

### PayPal Order ID Missing

```json
{
  "errors": [
    {
      "message": "The PayPal order id is required to confirm a PayPal Smart Button payment.",
      "path": ["confirmPaymentCart"]
    }
  ]
}
```

### Payment Not Verified

```json
{
  "errors": [
    {
      "message": "The payment could not be verified.",
      "path": ["confirmPaymentCart"]
    }
  ]
}
```

### Reference Does Not Belong to the Bearer

```json
{
  "errors": [
    {
      "message": "No payment was found for this reference.",
      "path": ["confirmPaymentCart"]
    }
  ]
}
```

## Use Cases

- Resolve the order after a WebView reached `successUrl` or `failureUrl`
- Place the order from the values a Razorpay or PayPal Smart Button SDK returned
- Poll for a PayPal Standard order until its IPN records the payment
- Recover a checkout whose WebView was dismissed, using the stored `reference`

## Notes

- **Poll, do not wait.** There is no webhook to this API. For the return-placed methods, call this mutation after the WebView returns and, for PayPal Standard, again until `paymentStatus` reads `success`.
- **Idempotent.** Repeating the call for a cart that already has an order returns that order.
- **Stripe has two ways in.** `reference` reads the order the return placed; `sessionId` verifies the session itself and places the order when nothing else has.

## Related Resources

- [Start Payment for an Online Payment Method](/api/graphql-api/shop/mutations/initiate-payment) — the other half of the flow
- [Generate the Checkout Success Message for a Placed Order](/api/graphql-api/shop/queries/get-checkout-message) — the message to show after this succeeds
- [Place an Order](/api/graphql-api/shop/mutations/place-order) — for offline payment methods
- [Get All Customer Orders](/api/graphql-api/shop/queries/get-customer-orders) — read the placed order in full
- [Checkout Workflow](/api/workflows/shop/checkout) — the whole sequence end to end
