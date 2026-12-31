---
outline: false
examples:
  - id: place-order-onsite
    title: Place the Order (on-site payment)
    description: Cash-on-delivery or money-transfer — the order is created immediately. Address, shipping method, and payment method must already be set on the cart, so the body is empty.
    request: |
      POST /api/shop/cart/place-order
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

      {}
    response: |
      HTTP/1.1 201 Created

      {
        "id": 9372,
        "cartToken": "1536",
        "orderId": "554",
        "redirect": false,
        "redirectUrl": null,
        "success": true,
        "message": "Order placed successfully"
      }
  - id: place-order-redirect
    title: Place the Order (payment gateway)
    description: Stripe / PayU / PhonePe / Razorpay / PayPal — no order is created yet; redirect the shopper to redirectUrl to complete payment.
    request: |
      POST /api/shop/cart/place-order
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

      {}
    response: |
      HTTP/1.1 201 Created

      {
        "id": 9372,
        "cartToken": "1536",
        "orderId": null,
        "redirect": true,
        "redirectUrl": "https://your-domain.com/stripe/redirect",
        "success": true,
        "message": "This payment method requires the shopper to complete payment on the gateway. Send them to redirectUrl; the order is created once the gateway confirms the payment."
      }
    commonErrors:
      - error: 422 Unprocessable Entity — the cart is not ready
        cause: The cart is empty, or its addresses, shipping method or payment method are not saved
        solution: Run the checkout steps in order; a repeated call after a success fails this way, because the cart was emptied
      - error: 422 Unprocessable Entity — the payment method cannot be placed here
        cause: The cart's payment method is `paypal_smart_button`, which captures the payment in its own client-side flow
        solution: Finish the payment with POST /api/shop/cart/payments/confirm and the paypalOrderId the customer approved
      - error: 400 Invalid input
        cause: The body carries a field — this operation accepts none
        solution: Send an empty JSON object
      - error: 401 Unauthorized
        cause: The X-STOREFRONT-KEY header is missing, or no bearer token was sent
        solution: Send the storefront key, and the cartToken from Create a Cart or a logged-in customer's token
      - error: 403 Forbidden
        cause: The storefront key is invalid or inactive, or the bearer may not act on this cart
        solution: Send a valid storefront key and the token of a cart you own

---

# Place the Order

Create an order from the shopping cart. This completes the checkout process.

## Endpoint

```
POST /api/shop/cart/place-order
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | The cart's own token as a Bearer token, or a logged-in customer's token. |

## Request Body

The address, shipping method, and payment method are set on the cart in the preceding checkout steps, so this operation accepts **no request fields at all** — send an empty JSON object:

```json
{}
```

Sending any field, including the shipping or payment choices, is rejected as invalid input.

## Response Fields (201 Created)

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The cart id the order was placed from (not the order id). |
| `cartToken` | string | The cart token. |
| `orderId` | string | The created order id — **only set on the on-site path**; `null` when a payment redirect is required. |
| `redirect` | boolean | `true` when the payment method needs the shopper sent to a payment page before the order exists. |
| `redirectUrl` | string | The payment page to open when `redirect` is `true`; `null` otherwise. |
| `success` | boolean | `true` when the call succeeded — order placed **or** redirect required. Failures return a 4xx with the reason, not `success: false`. |
| `message` | string | Human-readable result — "order placed", or an explanation to redirect the shopper to complete payment. |

### Two outcomes — branch on `redirect`

- **`redirect: false`** (cash-on-delivery, money-transfer) — the order exists; read `orderId`.
- **`redirect: true`** (stripe, payu, phonepe, razorpay, paypal) — **no order yet**. `orderId` is `null`; send the shopper to `redirectUrl` to pay. The order is created when the gateway returns to your success URL. `message` explains this.

On a genuine failure (empty cart, missing address/shipping/payment, suspended account, minimum-order not met) the endpoint returns a **4xx** with the exact reason in the error body — it does not return `success: false`.

## Order Status Values

A newly placed order starts at `pending`, or `processing` once payment is confirmed. The full set a storefront can see is listed on [List the Customer's Orders](/api/rest-api/shop/customer-orders/get-customer-orders).

## Prerequisites

Each step writes to the cart, and place-order reads what they left behind. They must run in this order:

1. A cart with at least one item.
2. A billing address, and a shipping address when the cart holds shippable items.
3. A shipping method, for a cart with shippable items.
4. A payment method.

A missing prerequisite is reported as `422`, naming what the cart is still missing — not as `success: false`. Read the problem document to know which step to send the shopper back to.

## After the Order Is Placed

- The cart is emptied and its token can no longer be used for checkout.
- The AI checkout success message, when Magic AI is enabled for it, is generated on demand by `GET /api/shop/checkout-messages/{order_id}` — placing the order never waits on it.
- The order confirmation email goes out to the address captured at checkout.
- The order appears in [List the Customer's Orders](/api/rest-api/shop/customer-orders/get-customer-orders) for a logged-in shopper. A guest order is not listed there — keep the returned `orderId` client-side.
- The invoice is created by the store, not at checkout, so [List Invoices for the Authenticated Customer](/api/rest-api/shop/customer-invoices/get-customer-invoices) may be empty right after placing.

## Use Cases

- **Finish a guest checkout** — the whole flow works with the cart token alone; capture `orderId` from the response, since a guest cannot look the order up afterwards.
- **Gateway checkout** — when `redirect` is `true`, hand the shopper to `redirectUrl` and wait for the gateway to return; do not treat the missing `orderId` as a failure.

## Best Practices

- **Branch on `redirect` before reading `orderId`** — on the redirect path there is no order yet and `orderId` is `null`.
- **Read the problem document on a failure, not the status code alone** — every missing prerequisite is a `422`, so only the message identifies which step to send the shopper back to.
- **Store `orderId` for guests immediately** — there is no guest order-lookup endpoint.
- **Do not retry blindly after a success** — the cart is emptied, so a second call fails with `422` rather than duplicating the order.

## Related Resources

- [Get the Cart](/api/rest-api/shop/cart/get-cart) — read the current items and recalculated totals
- [Save the Billing and Shipping Addresses](/api/rest-api/shop/checkout/set-billing-address) — save the billing address, and optionally a separate delivery address
- [Save the Billing and Shipping Addresses](/api/rest-api/shop/checkout/set-billing-address) — save both checkout addresses in one call
- [Select the Shipping Method](/api/rest-api/shop/checkout/set-shipping-method) — save the chosen rate on the cart
- [Select the Payment Method](/api/rest-api/shop/checkout/set-payment-method) — save the chosen payment method on the cart
- [List the Customer's Orders](/api/rest-api/shop/customer-orders/get-customer-orders) — the customer's order history
