---
outline: false
examples:
  - id: set-payment-method
    title: Select the Payment Method
    description: Save the chosen payment method on the cart.
    request: |
      POST /api/shop/cart/payment-methods
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

      {
        "paymentMethod": "cashondelivery"
      }
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "message": "Payment method saved successfully",
        "cartToken": "62f2b3f5-a455-4c78-93ba-eabca63d32ec",
        "paymentMethod": "cashondelivery",
        "paymentGatewayUrl": null,
        "paymentData": null
      }
    commonErrors:
      - error: 422 Unprocessable Entity — no shipping method saved, or the payment method is not available
        cause: The shipping step has not run, or the code is not one the store currently offers for this cart
        solution: Save a shipping method first, then use a method value from Get the Available Payment Methods
      - error: 400 Invalid input
        cause: paymentMethod was missing, the body nested it under a payment object, or it carries a field the operation does not accept
        solution: Send paymentMethod as a top-level string
      - error: 401 Unauthorized
        cause: The X-STOREFRONT-KEY header is missing, or no bearer token was sent
        solution: Send the storefront key, and the cartToken from Create a Cart or a logged-in customer's token

---

# Select the Payment Method

Save the chosen payment method on the cart.

## Endpoint

```
POST /api/shop/cart/payment-methods
```

A `GET` on the same path lists the methods to choose from — see [Get the Available Payment Methods](/api/rest-api/shop/checkout/get-payment-methods).

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | The cart's own token as a Bearer token, or a logged-in customer's token. |

## Request Body

```json
{
  "paymentMethod": "cashondelivery"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `paymentMethod` | string | Yes | The `method` value of the chosen option from [Get the Available Payment Methods](/api/rest-api/shop/checkout/get-payment-methods). |
| `paymentSuccessUrl` | string | No | Where a redirect gateway should return the shopper after a successful payment. |
| `paymentFailureUrl` | string | No | Where a redirect gateway should return the shopper after a failed payment. |
| `paymentCancelUrl` | string | No | Where a redirect gateway should return the shopper who cancels. |

Those four fields are the whole of what this operation accepts; the three URLs come back inside `paymentData` for a redirect gateway.

`paymentMethod` is a **top-level string**. A body that nests it as `{"payment": {"method": "…"}}` is read as missing and fails.

Do not hardcode the method list — which codes exist depends on the payment extensions the store has installed and enabled. A store typically offers `cashondelivery` and `moneytransfer` out of the box, with gateway methods such as `stripe`, `razorpay`, or `paypal_standard` added on top.

## Response Fields (201 Created)

| Field | Type | Description |
|-------|------|-------------|
| `paymentMethod` | string | The method now saved on the cart. |
| `cartToken` | string | The cart's token, unchanged. |
| `success` | boolean | `true` when the method was saved. |
| `message` | string | `Payment method saved successfully`. |
| `paymentGatewayUrl` | string | Gateway endpoint when the method posts to one, `null` for methods that complete in place. |
| `paymentData` | object | Extra data a gateway needs on the client — including the `paymentSuccessUrl`, `paymentFailureUrl` and `paymentCancelUrl` that were sent — `null` when there is none. |

The response is a confirmation object, not the cart. Fetch [Get the Cart](/api/rest-api/shop/cart/get-cart) if the summary needs refreshing.

## Validation

| Rule | Result |
|------|--------|
| `paymentMethod` present at the top level, and nothing but the four accepted fields sent | Otherwise `400 Invalid input`. |
| The method is currently offered for this cart | Otherwise `422`. |
| A shipping method is saved on the cart | Otherwise `422`. |
| A Bearer token identifies the cart | Otherwise `401`, or `403` when the bearer may not act on the cart. |

## Use Cases

- **Payment step of checkout** — post the selected `method`, then call [Place the Order](/api/rest-api/shop/checkout/place-order).
- **Hand off to a gateway** — when `paymentGatewayUrl` comes back non-null, the method completes off-site; start it with `POST /api/shop/cart/payments/initiate` rather than placing the order directly.

## Best Practices

- **Render the options from the API, not a hardcoded list** — the available methods differ per store and per installed extension.
- **Check `paymentGatewayUrl` before showing a "Place order" button** — an off-site method needs the gateway flow instead.
- **Set shipping before payment** — a cart with no shipping method saved is rejected with `422`.

## Related Resources

- [Get the Available Payment Methods](/api/rest-api/shop/checkout/get-payment-methods) — the payment methods the store offers
- [Save the Billing and Shipping Addresses](/api/rest-api/shop/checkout/set-billing-address) — save both checkout addresses in one call
- [Place the Order](/api/rest-api/shop/checkout/place-order) — turn the prepared cart into an order
