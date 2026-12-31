---
outline: false
---

# Checkout Workflow (Shop)

Turn a ready cart into an order: save the addresses, choose a shipping method, choose a payment method, then either place the order or hand the customer to a payment gateway. A signed-in customer's saved addresses and past orders are available so they can reuse them.

An address form needs the country and state lists to render its dropdowns, so fetch those alongside the saved addresses — they are public and cacheable, and they do not depend on the cart.

## Prerequisites

- A cart with at least one item ([Cart workflow](/api/workflows/shop/cart)).
- A valid storefront key, and the bearer token whose cart you are checking out — a guest cart token or a customer access token. Guests can complete the whole flow.

## Dependency Diagram

```mermaid
flowchart TD
  cart[Cart ready<br/>see Cart workflow] --> ctx{Customer<br/>signed in?}
  ctx -- customer --> saved[GET customer addresses<br/>to prefill the form]
  ctx -- guest --> billing
  saved --> billing[POST cart/addresses<br/>billing + shipping]
  billing --> shipm[GET cart/shipping-methods]
  shipm --> setship[POST cart/shipping-methods]
  setship --> paym[GET cart/payment-methods]
  paym --> setpay[POST cart/payment-methods]
  setpay --> kind{Online<br/>gateway?}
  kind -- no --> place[POST cart/place-order]
  kind -- yes --> init[POST cart/payments/initiate]
  init --> confirm[POST cart/payments/confirm]
```

## Ordered Call Table

| # | Step | Endpoint | Depends on | Note |
|---|------|----------|-----------|------|
| 1 | Read the saved addresses | [GET addresses](/api/rest-api/shop/checkout/get-addresses) · GraphQL `cartAddress` | a cart | Returns the billing and shipping addresses saved **on the cart**, as one object. A signed-in customer's address book is a separate read |
| 1b | Populate the address form | [GET countries](/api/rest-api/shop/countries/get-countries) · [GET country states](/api/rest-api/shop/countries/get-country-states) | — | Both are public reads. Fetch states per country; a country with none takes a free-text state |
| 2 | Save the addresses | [POST set-billing-address](/api/rest-api/shop/checkout/set-billing-address) · GraphQL `saveAddressCart` | a cart with items | One call saves billing and shipping; set `useForShipping` to reuse the billing address |
| 3 | List shipping methods | [GET shipping-methods](/api/rest-api/shop/checkout/get-shipping-methods) · GraphQL `shippingRates` | addresses saved | |
| 4 | Set the shipping method | [POST set-shipping-method](/api/rest-api/shop/checkout/set-shipping-method) · GraphQL `setShippingMethodCart` | a chosen rate | |
| 5 | List payment methods | [GET payment-methods](/api/rest-api/shop/checkout/get-payment-methods) · GraphQL `paymentMethods` | shipping method set | |
| 6 | Set the payment method | [POST set-payment-method](/api/rest-api/shop/checkout/set-payment-method) · GraphQL `setPaymentMethodCart` | a chosen method | Must be one the cart was offered; anything else is refused |
| 7a | Place the order (on-site methods) | [POST place-order](/api/rest-api/shop/checkout/place-order) · GraphQL `placeOrderCart` | payment method set | Cash on delivery and money transfer |
| 7b | Start the payment (online methods) | `POST /api/shop/cart/payments/initiate` · GraphQL `initiatePaymentCart` | payment method set | Returns how to hand the customer to the gateway |
| 7c | Confirm the payment | `POST /api/shop/cart/payments/confirm` · GraphQL `confirmPaymentCart` | an initiated payment | Returns the order once it exists |

> **GraphQL equivalents:** every mutation in this flow answers under the payload key `cart`. The two reads that are not mutations — `shippingRates` and `paymentMethods` — are plain list queries returning `ShippingRate` and `PaymentMethod`, not connections, so select them as bare lists rather than through `edges { node }`. The saved cart addresses come from the `cartAddress` query, which takes no arguments.

## Completing the Order

`GET` payment methods returns whatever the store has enabled for this cart. How the order gets created depends on which kind the customer picked.

| Kind | Methods | How the order is created |
|---|---|---|
| **On-site** | `cashondelivery`, `moneytransfer` | Call **place-order**. The order is created in that call. |
| **Redirect gateway** | Stripe, PhonePe, PayGlocal | **Initiate** returns `type: redirect` and a `redirectUrl`. Open it, watch for your success or failure URL, then **confirm** with `reference`. |
| **Form gateway** | PayU, PayPal Standard | **Initiate** returns `type: form` — POST `formFields` to `formAction`, then **confirm** with `reference`. |
| **SDK gateway** | Razorpay, PayPal Smart Button | **Initiate** returns `type: sdk` and `sdkData`. Open the gateway's SDK, then **confirm** with what it returned (the three Razorpay values, or `paypalOrderId`). |

For every gateway kind the order is created by the gateway's own return or by the confirmation — **do not call place-order for them**. `paypal_smart_button` in particular is refused at place-order, because it captures the payment in its own client-side flow; it has to go through initiate and confirm.

Three things worth knowing about confirm:

- It is **repeatable**. Once an order exists for the cart, every call returns that same order and no second order is created. That makes it safe to retry.
- It reports `paymentStatus: pending` while no order exists yet. PayPal Standard stays pending until PayPal's IPN records the payment, so poll until it reports success.
- **Nothing the client reports is trusted.** Razorpay's signature and PayPal's order are verified against the gateway before any order is placed.

::: warning Offsite return (mobile and WebView clients)
For a redirect or form gateway the order row is created when the customer's browser lands back on the store's return route. If your app closes the payment view too early, the payment can succeed with no order created. Keep the view open until it reaches your success or failure URL, then confirm.
:::

## End-to-End Sequence

- **Customer, on-site payment:** read saved addresses → save addresses → list and set a shipping method → list and set a payment method → place the order.
- **Guest, online payment:** save addresses → list and set a shipping method → list and set a payment method → initiate the payment → hand off to the gateway → confirm.

Follow each linked endpoint page for the exact request and response body.

## Customize

Every call above links to its **REST** endpoint page for concreteness. The sequence is transport-agnostic — the same flow works over GraphQL with the equivalent query or mutation, and each REST page cross-links to its GraphQL twin. Pick whichever transport your client uses; only the request shape changes, never the order of steps.

To change checkout behaviour on the server, see [Customization → Shop](/api/workflows/customization/).
