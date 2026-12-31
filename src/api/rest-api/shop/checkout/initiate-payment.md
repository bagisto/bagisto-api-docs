---
outline: false
examples:
  - id: initiate-payment-redirect
    title: Start Payment for an Online Payment Method
    description: A cart whose payment method is Stripe, PhonePe or PayGlocal. The answer carries the gateway page to open; no order exists yet.
    request: |
      curl -X POST "http://localhost/api/shop/cart/payments/initiate" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <cartToken>" \
        -d '{}'
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "cartId": 12,
        "method": "stripe",
        "type": "redirect",
        "reference": "12",
        "sessionId": "cs_test_a1b2c3",
        "redirectUrl": "https://checkout.stripe.com/c/pay/cs_test_a1b2c3",
        "formAction": null,
        "formFields": null,
        "sdkData": null,
        "successUrl": "https://example.com/checkout/onepage/success",
        "failureUrl": "https://example.com/checkout/cart",
        "message": "Payment started. Hand the customer to the gateway."
      }
    commonErrors:
      - error: 422 Unprocessable Content — the payment method needs no online payment
        cause: The cart's payment method is cash on delivery, money transfer, or any method outside the seven online gateways this operation knows
        solution: Place the order with POST /api/shop/cart/place-order instead
      - error: 422 Unprocessable Content — the cart is not ready
        cause: The addresses, the shipping method or the payment method are not saved, the cart is empty, or it carries an error such as an item out of stock
        solution: Run the checkout steps in order before starting a payment
      - error: 422 Unprocessable Content — the gateway is not configured, or refuses the currency
        cause: The merchant has not entered the gateway's credentials, the gateway does not take the store's base currency, or it answered without a usable payment page
        solution: Read the message, which names the supported currencies where the currency is the problem; the merchant fixes the credentials in the admin panel
      - error: 401 Unauthorized
        cause: The X-STOREFRONT-KEY header is missing, or no bearer token was sent
        solution: Send the storefront key, and the cartToken from Create a Cart or a logged-in customer's token
      - error: 404 Not Found
        cause: The bearer token has no active cart
        solution: Start again from the cart; a cart already turned into an order cannot start a second payment

  - id: initiate-payment-form
    title: Start a Form Payment (PayU, PayPal Standard)
    description: The gateway takes a posted form rather than a plain redirect, so the answer carries the form action and its fields.
    request: |
      curl -X POST "http://localhost/api/shop/cart/payments/initiate" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <cartToken>" \
        -d '{
          "paymentMethod": "payu"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "cartId": 12,
        "method": "payu",
        "type": "form",
        "reference": "12",
        "sessionId": null,
        "redirectUrl": null,
        "formAction": "https://test.payu.in/_payment",
        "formFields": {
          "key": "gtKFFx",
          "txnid": "12_1730798400",
          "amount": "109.00",
          "hash": "a1b2c3"
        },
        "sdkData": null,
        "successUrl": "https://example.com/checkout/onepage/success",
        "failureUrl": "https://example.com/checkout/cart",
        "message": "Payment started. Hand the customer to the gateway."
      }

  - id: initiate-payment-sdk
    title: Start an SDK Payment (Razorpay, PayPal Smart Button)
    description: The gateway's own SDK collects the payment in the client, so the answer carries the options to open it with and no return URLs.
    request: |
      curl -X POST "http://localhost/api/shop/cart/payments/initiate" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <cartToken>" \
        -d '{
          "paymentMethod": "razorpay"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "cartId": 12,
        "method": "razorpay",
        "type": "sdk",
        "reference": "12",
        "sessionId": null,
        "redirectUrl": null,
        "formAction": null,
        "formFields": null,
        "sdkData": {
          "key": "rzp_test_xxxxx",
          "amount": 10900,
          "currency": "INR",
          "order_id": "order_P9xYz"
        },
        "successUrl": null,
        "failureUrl": null,
        "message": "Payment started. Hand the customer to the gateway."
      }

---

# Start Payment for an Online Payment Method

Starts payment for the online payment method already saved on the cart of the bearer token, **instead of placing the order**. It is the headless counterpart of the redirect each gateway performs on the storefront, which reads the browser session's cart rather than a token.

For the seven online gateways this operation covers, a client calls it **in place of** [Place the Order](/api/rest-api/shop/checkout/place-order) — not after it. No order row exists when the call returns. The order is created either by the gateway's own return to the store, or by [Confirm a Payment and Return Its Order](/api/rest-api/shop/checkout/confirm-payment); which of the two depends on the gateway, and the section below spells out both sequences. Cash on delivery and money transfer have no payment to start and are placed with Place the Order as before.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/cart/payments/initiate` | POST |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | The cart's own token as a Bearer token, or a logged-in customer's token. |
| `Accept` | No | `application/json` |

A guest cart needs no account: the cart token alone drives the whole payment flow. The operation also declares the optional `X-Locale`, `X-Channel` and `X-Currency` headers that every storefront operation declares.

## Request Body

The cart already holds the payment method, so the body is optional and may be empty:

```json
{
  "paymentMethod": "razorpay"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `paymentMethod` | string | No | When sent, it must match the method saved on the cart; a different value is refused with `422`. Omit it to use whatever the cart holds. |

`paymentMethod` is the only field the operation declares. Unlike Place the Order, this operation denormalises with extra attributes allowed, so a body field it does not declare is ignored rather than refused — the processor reads `paymentMethod` only, from the body under either `paymentMethod` or `payment_method`.

## Response Fields

`201 Created`. Null values are not stripped from this response, so every key below is present on every answer, whichever gateway the cart uses.

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true` once the payment has been started. A failure answers a 4xx with the reason, not `success: false`. |
| `cartId` | integer | The cart the payment belongs to. |
| `method` | string | The payment method saved on the cart. |
| `type` | string | `redirect`, `form` or `sdk` — how to hand the customer to the gateway. |
| `reference` | string | The cart id as a string. It identifies this cart's payment and still resolves after the order is placed and the cart is closed, so store it before handing the customer over. |
| `sessionId` | string | Stripe only: the Stripe Checkout Session id. `null` for every other method. The confirmation accepts it as well as `reference`. |
| `redirectUrl` | string | `redirect` only: the gateway page to open. `null` otherwise. |
| `formAction` | string | `form` only: the gateway URL to POST `formFields` to. `null` otherwise. |
| `formFields` | object | `form` only: the fields to post, keyed by the gateway's own names. `null` otherwise. |
| `sdkData` | object | `sdk` only: the options to open the gateway's SDK with, keyed by the gateway's own names. `null` otherwise. |
| `successUrl` | string | The store page the gateway returns to once the payment is paid. `null` for `sdk`. |
| `failureUrl` | string | The store page the gateway returns to when the payment failed or was cancelled. `null` for `sdk`. |
| `message` | string | `Payment started. Hand the customer to the gateway.` |

The output class declares one further field, `id`, which the processor sets to the same cart id as `cartId`. The spec's response examples leave it out; the sibling Place the Order response does carry an `id` built the same way. Read `cartId` and `reference` rather than `id`.

`formFields` and `sdkData` are opaque JSON whose keys belong to the gateway, not to this API. Pass them through unchanged.

## What Each Gateway Returns

| `type` | Payment methods | What carries the hand-off |
|--------|-----------------|---------------------------|
| `redirect` | `stripe`, `phonepe`, `payglocal` | `redirectUrl` — open it. Stripe also sets `sessionId`. |
| `form` | `payu`, `paypal_standard` | `formAction` and `formFields` — POST the fields to the action. |
| `sdk` | `razorpay`, `paypal_smart_button` | `sdkData` — open the gateway's SDK with it. |

Razorpay's `sdkData` carries the Razorpay checkout options, including `key`, `amount`, `currency` and `order_id`. PayPal Smart Button's carries `orderId`, `clientId`, `currency` and `intent`, the PayPal order having been created server-side first.

`successUrl` and `failureUrl` are the store's own checkout success and cart pages, taken from the store's routes. They are not the optional `paymentSuccessUrl`, `paymentFailureUrl` and `paymentCancelUrl` that [Select the Payment Method](/api/rest-api/shop/checkout/set-payment-method) accepts — this operation does not apply those. For PayPal Standard the form's own `return` and `cancel_return` fields are replaced with signed return URLs of the API package, because the storefront's return page reads the browser session's cart and a headless client has none.

## The Call Sequence

Getting this order wrong is how a shopper pays and no order appears, so read it against the gateway kind the cart uses.

**Redirect and form gateways — `stripe`, `phonepe`, `payglocal`, `payu`, `paypal_standard`:**

1. Save the addresses, the shipping method and the payment method on the cart.
2. `POST /api/shop/cart/payments/initiate`. Store `reference`. **Do not call place-order.**
3. Open `redirectUrl` in a WebView, or POST `formFields` to `formAction` in one.
4. Keep the view open until it reaches `successUrl` (paid) or `failureUrl` (failed or cancelled). The gateway's return to the store is what creates the order; closing the view early can leave a paid payment with no order.
5. `POST /api/shop/cart/payments/confirm` with `reference`. The answer carries the order, or reports `paymentStatus: pending` while none exists yet.

**SDK gateways — `razorpay`, `paypal_smart_button`:**

1. Save the addresses, the shipping method and the payment method on the cart.
2. `POST /api/shop/cart/payments/initiate`. Store `reference`. **Do not call place-order** — a `paypal_smart_button` cart is refused there outright.
3. Open the gateway's SDK with `sdkData` and let the customer pay.
4. `POST /api/shop/cart/payments/confirm` with what the SDK returned — the three Razorpay values, or `paypalOrderId`. The confirmation verifies them with the gateway and places the order itself, paid and invoiced.

**Cash on delivery and money transfer** skip this endpoint entirely: save the payment method, then `POST /api/shop/cart/place-order`, which creates the order in that one call.

Place the Order still answers `201` with `redirect: true` and a `redirectUrl` for several of the online methods, but that URL is the store's own browser redirect route, which resolves the cart from the browser session. A headless client cannot complete a payment through it. Start the payment here instead.

The package sends no webhooks of its own to the client. Initiate and confirm together are how a headless client learns the outcome of a payment — poll the confirmation rather than wait for a callback.

## Which Payment Methods Apply

The seven methods above are an explicit list in the processor, keyed by method code, not a capability check. A cart whose payment method is anything else — cash on delivery, money transfer, or a gateway added by an extension the list does not name — is refused with `422` and the message *"The selected payment method needs no online payment. Place the order directly."*

Beyond that list, each gateway is checked before the customer is handed over:

| Check | Result when it fails |
|-------|----------------------|
| The merchant has entered the gateway's credentials | `422` — *"This payment method is not configured."* |
| The gateway accepts the cart's base currency, or for PayPal Smart Button the cart currency | `422` — *"This payment method does not support the store currency"*, naming the currencies it does support |
| The gateway answered with a usable payment page, form or order | `422` — *"The payment could not be started. Please try again or choose another payment method."* |

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `400` | Invalid input. The operation ignores undeclared body fields, so this is a malformed request rather than an unexpected one. |
| `401` | The storefront key is missing, or no bearer cart token was sent. |
| `403` | The storefront key is invalid or inactive, or the bearer may not act on this cart. |
| `404` | The bearer token has no active cart. |
| `422` | The cart is not ready, its payment method is not an online gateway or is not configured, the store currency is not supported, or the gateway refused the payment. |

```json
{
  "type": "/errors/422",
  "title": "Unprocessable Content",
  "status": 422,
  "detail": "The selected payment method needs no online payment. Place the order directly."
}
```

Every `422` reason above shares one status code, so branch on the `detail` message, not on the code.

## Related Resources

- [Confirm a Payment and Return Its Order](/api/rest-api/shop/checkout/confirm-payment) — the other half of the flow
- [Select the Payment Method](/api/rest-api/shop/checkout/set-payment-method) — saves the method this operation starts
- [Get the Available Payment Methods](/api/rest-api/shop/checkout/get-payment-methods) — what the cart may be set to
- [Place the Order](/api/rest-api/shop/checkout/place-order) — for cash on delivery and money transfer
- [Start Payment for an Online Payment Method](/api/graphql-api/shop/mutations/initiate-payment) — the same operation over GraphQL
- [Checkout Workflow](/api/workflows/shop/checkout) — the whole sequence end to end
