---
outline: false
examples:
  - id: initiate-payment-redirect
    title: Start a Redirect Payment
    description: Start payment for a cart whose payment method is Stripe, PhonePe or PayGlocal, and read the URL to open.
    query: |
      mutation InitiatePayment($input: initiatePaymentCartInput!) {
        initiatePaymentCart(input: $input) {
          cart {
            success
            cartId
            method
            type
            reference
            sessionId
            redirectUrl
            successUrl
            failureUrl
            message
          }
        }
      }
    variables: |
      {
        "input": {}
      }
    response: |
      {
        "data": {
          "initiatePaymentCart": {
            "cart": {
              "success": true,
              "cartId": 12,
              "method": "stripe",
              "type": "redirect",
              "reference": "12",
              "sessionId": "cs_test_a1b2c3",
              "redirectUrl": "https://checkout.stripe.com/c/pay/cs_test_a1b2c3",
              "successUrl": "https://example.com/checkout/onepage/success",
              "failureUrl": "https://example.com/checkout/cart",
              "message": "Payment started. Hand the customer to the gateway."
            }
          }
        }
      }
    commonErrors:
      - error: Payment method not online
        cause: The cart's payment method is cash on delivery or money transfer, which needs no online payment
        solution: Place the order with `placeOrder` instead of starting a payment
      - error: Payment method mismatch
        cause: The `paymentMethod` sent does not match the one saved on the cart
        solution: Omit `paymentMethod`, or send exactly the method `setPaymentMethod` saved
      - error: UNAUTHENTICATED
        cause: Missing or invalid bearer token
        solution: Send the cart token of a guest cart, or a customer access token, as the bearer

  - id: initiate-payment-form
    title: Start a Form Payment
    description: Start payment for a PayU or PayPal Standard cart and read the form to post to the gateway.
    query: |
      mutation InitiatePayment($input: initiatePaymentCartInput!) {
        initiatePaymentCart(input: $input) {
          cart {
            success
            method
            type
            reference
            formAction
            formFields
            successUrl
            failureUrl
          }
        }
      }
    variables: |
      {
        "input": {
          "paymentMethod": "payu"
        }
      }
    response: |
      {
        "data": {
          "initiatePaymentCart": {
            "cart": {
              "success": true,
              "method": "payu",
              "type": "form",
              "reference": "12",
              "formAction": "https://test.payu.in/_payment",
              "formFields": {
                "key": "gtKFFx",
                "txnid": "12_1730798400",
                "amount": "109.00",
                "hash": "a1b2c3"
              },
              "successUrl": "https://example.com/checkout/onepage/success",
              "failureUrl": "https://example.com/checkout/cart"
            }
          }
        }
      }

  - id: initiate-payment-sdk
    title: Start an SDK Payment
    description: Start payment for a Razorpay or PayPal Smart Button cart and read what the gateway SDK needs.
    query: |
      mutation InitiatePayment($input: initiatePaymentCartInput!) {
        initiatePaymentCart(input: $input) {
          cart {
            success
            method
            type
            reference
            sdkData
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "paymentMethod": "razorpay"
        }
      }
    response: |
      {
        "data": {
          "initiatePaymentCart": {
            "cart": {
              "success": true,
              "method": "razorpay",
              "type": "sdk",
              "reference": "12",
              "sdkData": {
                "key": "rzp_test_xxxxx",
                "amount": 10900,
                "currency": "INR",
                "order_id": "order_P9xYz"
              },
              "message": "Payment started. Hand the customer to the gateway."
            }
          }
        }
      }
---

# Start Payment for an Online Payment Method

## About

The `initiatePaymentCart` mutation starts payment for the online payment method already saved on the cart of the bearer token, **instead of placing the order**. It is the headless counterpart of the redirect each gateway performs on the storefront, which reads the browser session's cart rather than a token.

Addresses, a shipping method and a payment method must already be saved on the cart. Cash on delivery and money transfer need no online payment and are placed with [`placeOrder`](/api/graphql-api/shop/mutations/place-order) directly — calling this mutation for them fails.

The answer says, in `type`, how to hand the customer to the gateway:

| `type` | Payment methods | What the client does |
|---|---|---|
| `redirect` | `stripe`, `phonepe`, `payglocal` | Open `redirectUrl`. |
| `form` | `payu`, `paypal_standard` | POST `formFields` to `formAction`. |
| `sdk` | `razorpay`, `paypal_smart_button` | Open the gateway SDK with `sdkData`. |

For `redirect` and `form`, open the page in a WebView and watch for `successUrl` (paid) or `failureUrl` (failed or cancelled); the gateway's own return places the order. Then call [`confirmPaymentCart`](/api/graphql-api/shop/mutations/confirm-payment) with `reference` to read it. For `sdk`, call `confirmPaymentCart` with what the SDK returned.

**The package sends no webhooks of its own.** `initiatePaymentCart` together with `confirmPaymentCart` is how a headless client learns the outcome of a payment — poll the confirmation rather than wait for a callback.

`reference` identifies this cart's payment and still resolves after the order is placed, so it is the value to keep.

## Authentication

This mutation needs the storefront key and a bearer token — the **cart token** of a guest cart, or a **customer access token**:

```
Authorization: Bearer <cartToken | accessToken>
X-STOREFRONT-KEY: <storefrontKey>
```

A customer access token is valid for a short window and is renewed with `refreshCustomerSession`; see [Authentication](/api/graphql-api/authentication) for the refresh rules before building a checkout that spans a gateway round trip.

## Arguments

Every argument is a field of `initiatePaymentCartInput`, passed under `input`.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `paymentMethod` | `String` | No | When sent, it must match the payment method saved on the cart. Omit it to use whatever the cart holds. |
| `clientMutationId` | `String` | No | Echoed back unchanged, for clients that correlate mutations. |

## Possible Returns

The payload answers under **`cart`**, of type `initiatePaymentCartPayloadData`.

| Field | Type | Description |
|-------|------|-------------|
| `success` | `Boolean!` | `true` once the payment has been started. |
| `cartId` | `Int` | Numeric ID of the cart the payment belongs to. |
| `_id` | `Int` | Same numeric identifier, in the form every resource exposes. |
| `id` | `ID!` | IRI identifier of the payment session. |
| `method` | `String` | The payment method the cart holds, e.g. `stripe`, `payu`, `razorpay`. |
| `type` | `String` | `redirect`, `form` or `sdk` — how to hand the customer over. |
| `reference` | `String` | Identifies this cart's payment. Send it to `confirmPaymentCart`. |
| `sessionId` | `String` | Stripe only: the Stripe Checkout Session ID. `null` for every other method. |
| `redirectUrl` | `String` | `redirect` only: the gateway page to open. |
| `formAction` | `String` | `form` only: the URL to POST the form to. |
| `formFields` | `Iterable` | `form` only: the form fields to post, as opaque JSON. Select the field itself — it has no subfields. |
| `sdkData` | `Iterable` | `sdk` only: what the gateway SDK needs, as opaque JSON. Select the field itself — it has no subfields. |
| `successUrl` | `String` | The URL the gateway returns to on success. `null` for `sdk`. |
| `failureUrl` | `String` | The URL the gateway returns to on failure or cancellation. `null` for `sdk`. |
| `message` | `String!` | `Payment started. Hand the customer to the gateway.` |

`formFields` and `sdkData` are `Iterable` — opaque JSON whose keys are the gateway's own. The examples above show what each gateway puts there; treat the keys as the gateway's contract, not this API's.

## Error Handling

### Payment Method Needs No Online Payment

```json
{
  "errors": [
    {
      "message": "The selected payment method needs no online payment. Place the order directly.",
      "path": ["initiatePaymentCart"]
    }
  ]
}
```

### Payment Method Mismatch

```json
{
  "errors": [
    {
      "message": "The payment method does not match the one saved on the cart.",
      "path": ["initiatePaymentCart"]
    }
  ]
}
```

### Gateway Not Configured

```json
{
  "errors": [
    {
      "message": "This payment method is not configured.",
      "path": ["initiatePaymentCart"]
    }
  ]
}
```

### Payment Could Not Be Started

```json
{
  "errors": [
    {
      "message": "The payment could not be started. Please try again or choose another payment method.",
      "path": ["initiatePaymentCart"]
    }
  ]
}
```

## Use Cases

- Drive a mobile or WebView checkout through Stripe, PhonePe or PayGlocal
- Post a PayU or PayPal Standard form from a native client
- Open the Razorpay or PayPal Smart Button SDK with the values the server signed
- Keep a `reference` so a dropped WebView can still resolve the order afterwards

## Notes

- **Currency.** A gateway that does not support the store currency is refused with *"This payment method does not support the store currency"*, naming the currencies it does support.
- **One cart, one order.** The reference resolves to the cart, and the confirmation never places a second order for a cart that already has one.
- **Offline methods.** `cashondelivery` and `moneytransfer` are placed with `placeOrder`; they never appear here.

## Related Resources

- [Confirm a Payment and Return Its Order](/api/graphql-api/shop/mutations/confirm-payment) — the other half of the flow
- [Select the Payment Method](/api/graphql-api/shop/mutations/set-payment-method) — saves the method this mutation starts
- [Get the Available Payment Methods](/api/graphql-api/shop/queries/get-payment-methods) — what the cart may be set to
- [Place an Order](/api/graphql-api/shop/mutations/place-order) — for offline payment methods
- [Checkout Workflow](/api/workflows/shop/checkout) — the whole sequence end to end
