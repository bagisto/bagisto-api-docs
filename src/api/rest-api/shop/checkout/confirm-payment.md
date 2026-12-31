---
outline: false
examples:
  - id: confirm-payment-reference
    title: Confirm a Payment and Return Its Order
    description: Read the order the gateway's own return placed, using the reference the payment was started with. Stripe, PhonePe, PayGlocal, PayU and PayPal Standard.
    request: |
      curl -X POST "http://localhost/api/shop/cart/payments/confirm" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <cartToken>" \
        -d '{
          "reference": "12"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "cartId": 12,
        "orderId": "42",
        "orderIncrementId": "42",
        "status": "processing",
        "paymentStatus": "success",
        "message": "Payment confirmed and order placed."
      }
    commonErrors:
      - error: 422 Unprocessable Content — the reference is missing
        cause: The cart's payment method places its order on the gateway's return, and no reference or sessionId was sent
        solution: Send the reference the initiate call returned
      - error: 422 Unprocessable Content — the payment method needs no confirmation
        cause: The cart's payment method is cash on delivery or money transfer, so there is nothing to confirm
        solution: Place the order with POST /api/shop/cart/place-order instead
      - error: 422 Unprocessable Content — the payment could not be verified
        cause: The Razorpay signature, order or payment, or the PayPal order, did not verify against the gateway, or the amount did not cover the cart
        solution: Send exactly the values the gateway's checkout returned, unaltered
      - error: 404 Not Found
        cause: The reference is not a cart of the bearer token, or — on a call that sends no reference — the bearer has no active cart
        solution: Send the reference of your own cart; after an order exists the cart is closed, so the reference is the only way back to it

  - id: confirm-payment-pending
    title: Read a Payment That Has Not Completed
    description: The same call before the gateway return has placed the order. The answer is a 201 with no order on it.
    request: |
      curl -X POST "http://localhost/api/shop/cart/payments/confirm" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <cartToken>" \
        -d '{
          "reference": "12"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "success": false,
        "cartId": 12,
        "orderId": null,
        "orderIncrementId": null,
        "status": null,
        "paymentStatus": "pending",
        "message": "The payment has not been completed yet. No order has been placed."
      }

  - id: confirm-payment-razorpay
    title: Confirm a Razorpay Payment
    description: Send the three values the Razorpay checkout returned. They are verified against Razorpay, and the order is placed, paid and invoiced by this call.
    request: |
      curl -X POST "http://localhost/api/shop/cart/payments/confirm" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <cartToken>" \
        -d '{
          "razorpayOrderId": "order_P9xYz",
          "razorpayPaymentId": "pay_P9xZa",
          "razorpaySignature": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "cartId": 12,
        "orderId": "43",
        "orderIncrementId": "43",
        "status": "processing",
        "paymentStatus": "success",
        "message": "Payment confirmed and order placed."
      }

  - id: confirm-payment-paypal-smart-button
    title: Confirm a PayPal Smart Button Payment
    description: Send the PayPal order the customer approved. It is checked against this cart and total, captured, and the store order is placed.
    request: |
      curl -X POST "http://localhost/api/shop/cart/payments/confirm" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <cartToken>" \
        -d '{
          "paypalOrderId": "5O190127TN364715T"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "cartId": 12,
        "orderId": "44",
        "orderIncrementId": "44",
        "status": "processing",
        "paymentStatus": "success",
        "message": "Payment confirmed and order placed."
      }

---

# Confirm a Payment and Return Its Order

Returns the order of a payment started with [Start Payment for an Online Payment Method](/api/rest-api/shop/checkout/initiate-payment), for the cart of the bearer token — and, for Razorpay and PayPal Smart Button, places that order after verifying the payment with the gateway.

The package sends no webhooks to the client, so this call is how a headless checkout learns whether a payment succeeded. It never follows [Place the Order](/api/rest-api/shop/checkout/place-order): the two are alternative endings to a checkout, and for an online gateway the order arrives here or at the gateway's own return, never from place-order.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/cart/payments/confirm` | POST |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | The cart's own token as a Bearer token, or a logged-in customer's token — the same bearer the payment was started with. |
| `Accept` | No | `application/json` |

A guest cart token works throughout; no account is required. A customer access token is short-lived and a gateway round trip can outlast it, so refresh the token before confirming rather than after a failure — see [Authentication](/api/rest-api/authentication).

## Request Body

The body is required. Send the set of fields that matches how the payment was started; none is individually required by the schema, but a call that sends nothing usable is refused.

```json
{
  "reference": "12"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `reference` | string | No | The `reference` the initiate call returned. Resolves the cart whether or not it has become an order. |
| `sessionId` | string | No | Stripe only: the Stripe Checkout Session id from the initiate call. |
| `razorpayOrderId` | string | No | Razorpay only: `razorpay_order_id` from the Razorpay checkout response. |
| `razorpayPaymentId` | string | No | Razorpay only: `razorpay_payment_id` from the Razorpay checkout response. |
| `razorpaySignature` | string | No | Razorpay only: `razorpay_signature` from the Razorpay checkout response. |
| `paypalOrderId` | string | No | PayPal Smart Button only: the PayPal order id the customer approved, the `sdkData.orderId` from the initiate call. |

These are the six fields the spec declares. The processor reads each one under its snake_case name as well, so `razorpay_order_id`, `razorpay_payment_id` and `razorpay_signature` — the names Razorpay's own response uses — are accepted unchanged. The spec documents only the camelCase form, so prefer it.

**Send one set, not several.** `sessionId` is read first and takes the Stripe session path whatever else the body holds; `reference` is read next; only a body with neither falls through to the Razorpay and PayPal Smart Button values, which are read from the cart's own payment method.

## Response Fields

`201 Created`, both when an order exists and when none does yet. Null values are not stripped, so every key below is present on every answer.

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true` when an order exists for the cart and its payment is recorded; `false` while the payment is still outstanding. |
| `cartId` | integer | The cart the payment belongs to. |
| `orderId` | string | The placed order's numeric id, as a string, or `null` while no order exists. |
| `orderIncrementId` | string | The order number shown to the customer, or `null`. |
| `status` | string | The order's own status, such as `processing`, or `null` while no order exists. This is the order status, not a flag. |
| `paymentStatus` | string | `success` or `pending` — the only two values it takes. |
| `message` | string | `Payment confirmed and order placed.`, `The payment has not been completed yet. No order has been placed.`, or for a PayPal Standard order awaiting its IPN, `The order is placed. PayPal has not confirmed the payment yet.` |

As on the initiate response, the output class declares a further `id` set to the same cart id as `cartId`; the spec's examples leave it out. Read `cartId` and `orderId`.

## What to Send, and What Happens

| Payment methods | Send | What this call does |
|-----------------|------|---------------------|
| `stripe`, `phonepe`, `payglocal`, `payu`, `paypal_standard` | `reference` | Reads the order the gateway's own return placed. It places nothing itself. |
| `stripe` | `sessionId` | Verifies the Stripe Checkout Session — that it exists, belongs to this bearer's cart, and charged that cart's base currency and base grand total — then places the order through the store's Stripe settlement when neither the webhook nor the return has. |
| `razorpay` | `razorpayOrderId`, `razorpayPaymentId`, `razorpaySignature` | Verifies the signature, the Razorpay order and the payment against Razorpay, then places the order paid and invoiced. |
| `paypal_smart_button` | `paypalOrderId` | Checks the PayPal order belongs to this cart and total, captures it, then places the order paid and invoiced. |

Nothing the client reports is trusted: every value above is checked with the gateway, or against the cart, before an order is placed. A Razorpay order raised for another cart, a payment that does not cover the cart, a forged signature and a Stripe session whose amount or currency differs from the cart are each refused with `422` and no order.

A cart whose payment method needs no online payment — cash on delivery, money transfer, or any method outside the seven online gateways — is refused with `422` and *"The selected payment method needs no confirmation."*

## Pending, Failed, and Confirmed Twice

**Pending.** `paymentStatus: pending` with `orderId: null` means no order exists for the cart. The call succeeded; the payment has not. It is a `201`, not an error, and treating the missing `orderId` as a failure is the common mistake.

**Failure looks the same as pending.** `paymentStatus` has only `success` and `pending`, so a payment the customer cancelled at the gateway, and a payment still in flight, both answer `pending` with no order. The call does not report that a gateway refused a payment; it reports only that no order exists. Use the `failureUrl` the initiate call returned — the page the WebView lands on — to tell a failed payment from an unfinished one, and keep the shopper's cart intact either way.

**PayPal Standard is placed pending.** The order row is created when PayPal returns the customer, but `paymentStatus` stays `pending` until PayPal's IPN records the payment, with `orderId` already set and the message *"The order is placed. PayPal has not confirmed the payment yet."* Repeat the call until it reports `success`.

**Confirming twice is safe.** Once an order exists for the cart, every call that names it returns that same order and no second order is placed — the processor looks the cart's order up before it settles anything. That holds for `reference` and for Stripe's `sessionId` alike.

**Repeat with `reference`, not with the SDK values.** The Razorpay and PayPal Smart Button path resolves the bearer's *active* cart, and placing the order closes the cart. A second call carrying only the SDK values therefore finds no active cart and answers `404`. Store the `reference` from the initiate call and send that to read the order again.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `400` | Invalid input. |
| `401` | The storefront key is missing, or no bearer cart token was sent. |
| `403` | The storefront key is invalid or inactive, or the bearer may not act on this cart. |
| `404` | The reference is not a cart of the bearer token, or the bearer has no active cart. |
| `422` | The payment method needs no confirmation, a required value is missing, or the payment could not be verified. |

```json
{
  "type": "/errors/422",
  "title": "Unprocessable Content",
  "status": 422,
  "detail": "The payment could not be verified."
}
```

The `422` messages a client has to tell apart are *"Send the reference returned when the payment was started."*, *"The selected payment method needs no confirmation."*, *"The Razorpay order id, payment id and signature are required."*, *"The PayPal order id is required to confirm a PayPal Smart Button payment."* and *"The payment could not be verified."* — one status code for all of them, so branch on `detail`. A reference that names someone else's cart answers `404` with *"No payment was found for this reference."*

## Related Resources

- [Start Payment for an Online Payment Method](/api/rest-api/shop/checkout/initiate-payment) — the other half of the flow
- [Generate the Checkout Success Message for a Placed Order](/api/rest-api/shop/checkout/checkout-message) — the message to show once this succeeds
- [Place the Order](/api/rest-api/shop/checkout/place-order) — for cash on delivery and money transfer
- [List the Customer's Orders](/api/rest-api/shop/customer-orders/get-customer-orders) — read the placed order in full
- [Confirm a Payment and Return Its Order](/api/graphql-api/shop/mutations/confirm-payment) — the same operation over GraphQL
- [Checkout Workflow](/api/workflows/shop/checkout) — the whole sequence end to end
