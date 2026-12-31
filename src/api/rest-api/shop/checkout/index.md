---
outline: false
apiType: rest
---

# Checkout

The Checkout menu turns a prepared cart into a placed order. It runs as a sequence: set the addresses, choose a shipping method, choose a payment method, then place the order.

Every step sits under `/api/shop/cart`, because each one writes to the cart the bearer token names.

## The checkout sequence

Checkout is order-sensitive — each step unlocks the next:

1. **Set the shipping and billing addresses** (or read back the saved ones). Addresses are required before shipping rates can be calculated.
2. **Get shipping methods** for the cart, then **set** the chosen one.
3. **Get payment methods**, then **set** the chosen one.
4. **Place the order** to finalise the cart into an order.

Calling a step out of order (e.g. asking for shipping methods before addresses are saved) is rejected — complete the earlier step first.

## Body Shapes to Get Right

Three of the four write steps have a shape that is easy to guess wrong:

| Step | Send | Not |
|------|------|-----|
| Address | Flat `billingFirstName`, `billingAddress`, `billingCity`, … plus `useForShipping` | A nested `billing: { … }` object |
| Shipping method | `shippingMethod`, holding the rate's **`method`** value | `shippingMethodCode`, or the rate's `id` |
| Payment method | `paymentMethod` as a top-level string | A nested `payment: { method }` object |
| Place order | No body at all — the operation accepts no request fields | Anything — the cart already holds every choice |

The shipping rate list is where this bites most: a rate carries both `id` (`flatrate_flatrate_flatrate`) and `method` (`flatrate_flatrate`), and only `method` is accepted.

## A Step Run Out of Order Answers 422

A missing prerequisite comes back as `422` naming the step that is outstanding — no addresses saved, no shipping method saved, or the cart not ready for an order. A body that is malformed or carries a field the operation does not accept answers `400 Invalid input`. Read the problem document to know which step to send the shopper back to; the status code alone only separates "bad request" from "not ready yet".

## Two Outcomes When Placing an Order

Place the Order answers `201` either way, and `redirect` decides what happens next. With `redirect: false` the order exists and `orderId` is set. With `redirect: true` there is **no order yet**: `orderId` is `null` and the shopper must be sent to `redirectUrl`, where the gateway creates the order once payment clears. Treating the missing `orderId` as a failure is the common mistake.

Afterwards the cart is emptied, so a repeated call fails rather than duplicating the order. A guest order is not listed under customer orders, so capture `orderId` client-side at that moment.

## Guest and Customer Checkout

The whole sequence works with a cart token alone — no account required. A logged-in customer sends their own Bearer token instead, and can prefill the address step from their saved addresses, though checkout stores its own copy of the address on the cart rather than referencing the address-book row.

## Operations

Checkout runs as an ordered sequence. Each step depends on the one before, and the shipping and payment lists come back empty until their prerequisite is saved.

| Step | Operation | Method & Path |
|------|-----------|---------------|
| 1 | [Save the Billing and Shipping Addresses](/api/rest-api/shop/checkout/set-billing-address) | `POST /api/shop/cart/addresses` |
| 1a | [Save the Billing and Shipping Addresses](/api/rest-api/shop/checkout/set-billing-address) | `POST /api/shop/cart/addresses` — send `useForShipping: false` for a separate delivery address |
| 2 | [Get the Available Shipping Methods](/api/rest-api/shop/checkout/get-shipping-methods) | `GET /api/shop/cart/shipping-methods` |
| 3 | [Select the Shipping Method](/api/rest-api/shop/checkout/set-shipping-method) | `POST /api/shop/cart/shipping-methods` |
| 4 | [Get the Available Payment Methods](/api/rest-api/shop/checkout/get-payment-methods) | `GET /api/shop/cart/payment-methods` |
| 5 | [Select the Payment Method](/api/rest-api/shop/checkout/set-payment-method) | `POST /api/shop/cart/payment-methods` |
| 6 | [Place the Order](/api/rest-api/shop/checkout/place-order) | `POST /api/shop/cart/place-order` |
| — | [Get the Billing and Shipping Addresses](/api/rest-api/shop/checkout/get-addresses) | `GET /api/shop/cart/addresses` — read back what step 1 saved |

Reading a list and saving a choice now share one path per step: `GET /api/shop/cart/shipping-methods` lists the rates and `POST` to the same path saves the chosen one, and the payment step works the same way. One endpoint saves both addresses — there is no separate billing and shipping call.

## Online Payment and the Success Message

Three further Checkout operations sit outside the ordered sequence above:

| Operation | Method & Path |
|-----------|---------------|
| [Start Payment for an Online Payment Method](/api/rest-api/shop/checkout/initiate-payment) | `POST /api/shop/cart/payments/initiate` |
| [Confirm a Payment and Return Its Order](/api/rest-api/shop/checkout/confirm-payment) | `POST /api/shop/cart/payments/confirm` |
| [Generate the Checkout Success Message for a Placed Order](/api/rest-api/shop/checkout/checkout-message) | `GET /api/shop/checkout-messages/{order_id}` |

`payments/initiate` replaces Place the Order for an online payment method, handing the shopper to the gateway instead of creating the order, and `payments/confirm` returns the resulting order afterwards.

All Checkout endpoints require the storefront key and the active cart's token — see [Authentication](/api/rest-api/authentication).
