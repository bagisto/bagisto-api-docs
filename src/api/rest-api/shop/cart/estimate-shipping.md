---
outline: false
examples:
  - id: estimate-shipping
    title: Estimate Shipping and Tax for the Cart
    description: Post a country, state and postcode and read the cart back with its tax and totals recalculated for that destination. The address is used for the estimate only and is not saved.
    request: |
      curl -X POST "http://localhost/api/shop/cart/estimate-shipping" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer 62f2b3f5-a455-4c78-93ba-eabca63d32ec" \
        -d '{
          "country": "US",
          "state": "CA",
          "postcode": "90001"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "id": 495,
        "cartToken": "62f2b3f5-a455-4c78-93ba-eabca63d32ec",
        "customerId": null,
        "channelId": 1,
        "itemsCount": 1,
        "itemsQty": 1,
        "items": [
          {
            "id": 358,
            "cartId": 495,
            "productId": 2,
            "name": "Blossom Breeze Cotton Printed Short Skirt",
            "sku": "ws-blossom-skirt",
            "quantity": 1,
            "price": 24.99,
            "total": 24.99,
            "taxAmount": 0,
            "type": "simple",
            "formattedPrice": "$24.99",
            "formattedTotal": "$24.99"
          }
        ],
        "subtotal": 24.99,
        "discountAmount": 0,
        "taxAmount": 0,
        "shippingAmount": 0,
        "grandTotal": 24.99,
        "formattedSubtotal": "$24.99",
        "formattedTaxAmount": "$0.00",
        "formattedShippingAmount": "$0.00",
        "formattedGrandTotal": "$24.99",
        "couponCode": null,
        "selectedShippingRate": null,
        "shippingAddress": null,
        "billingAddress": null,
        "appliedTaxes": [],
        "isGuest": true
      }
    commonErrors:
      - error: 400 Bad Request
        cause: The address details are incomplete — one of country, state or postcode is missing or empty
        solution: Send all three keys with non-empty values; only shippingMethod is optional.
      - error: 401 Unauthorized
        cause: No cart or customer token was sent as the Bearer token, or the X-STOREFRONT-KEY header is missing
        solution: Send the storefront key and the cartToken from Create Cart, or a signed-in customer's token.
      - error: 401 Unauthorized
        cause: The bearer token names no cart
        solution: Create a cart with POST /api/shop/cart and send the cartToken it returns.

  - id: estimate-shipping-with-method
    title: Estimate with a Chosen Shipping Method
    description: Add shippingMethod to price a particular rate. The figure fills in only where the cart already holds rates for that method, collected by Get the Available Shipping Methods.
    request: |
      curl -X POST "http://localhost/api/shop/cart/estimate-shipping" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer 62f2b3f5-a455-4c78-93ba-eabca63d32ec" \
        -d '{
          "country": "US",
          "state": "CA",
          "postcode": "90001",
          "shippingMethod": "flatrate_flatrate"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "id": 495,
        "cartToken": "62f2b3f5-a455-4c78-93ba-eabca63d32ec",
        "itemsCount": 1,
        "subtotal": 24.99,
        "discountAmount": 0,
        "taxAmount": 0,
        "shippingAmount": 10,
        "grandTotal": 34.99,
        "formattedSubtotal": "$24.99",
        "formattedTaxAmount": "$0.00",
        "formattedShippingAmount": "$10.00",
        "formattedGrandTotal": "$34.99",
        "selectedShippingRateTitle": "Flat Rate",
        "couponCode": null
      }

---

# Estimate Shipping and Tax for the Cart

Prices the cart of the bearer token for a destination the shopper types in, before any address has been saved. Post a country, state and postcode; the cart comes back with its tax and totals recalculated as if it were being shipped there, so a cart page can show "delivery to 90001" without starting checkout.

This is the cart-page quote, not a checkout step. The address travels with the request and is **never saved** — the real figures are settled when the shopper saves an address and chooses a rate at checkout.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/cart/estimate-shipping` | POST |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <cartToken>` for a guest, or the customer's Bearer token when signed in |
| `Accept` | No | `application/json` |
| `X-Locale` | No | Locale code. Defaults to the channel's default locale. |
| `X-Channel` | No | Channel code. Defaults to the current channel. |
| `X-Currency` | No | Currency code. Changes the `formatted*` amounts. |

**No sign-in is required.** The operation accepts a guest cart token as readily as a customer access token — a guest estimating delivery is the ordinary case.

## Request Body

```json
{
  "country": "US",
  "state": "CA",
  "postcode": "90001",
  "shippingMethod": "flatrate_flatrate"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `country` | string | Yes | Country code, as listed by [Get Countries](/api/rest-api/shop/countries/get-countries). |
| `state` | string | Yes | State or province code for that country, from [Get Country States](/api/rest-api/shop/countries/get-country-states). |
| `postcode` | string | Yes | Postal code at the destination. |
| `shippingMethod` | string | No | A shipping method code such as `flatrate_flatrate`, from [Get the Available Shipping Methods](/api/rest-api/shop/checkout/get-shipping-methods). |

All three address keys are required together: a missing or empty `country`, `state` or `postcode` is rejected with `400` before anything is calculated. The keys are exactly as above — the snake_case form `shipping_method` is accepted as well, because the processor snake-cases and camel-cases body keys onto the same input, but the specification documents `shippingMethod`, so prefer it.

## Response Fields

`201 Created`, carrying the **whole cart** — the same object [Get the Cart](/api/rest-api/shop/cart/get-cart) returns, with the fields below the ones an estimate moves. Unlike the other cart writes, this one adds no `success` or `message`.

| Field | Type | Description |
|-------|------|-------------|
| `taxAmount` / `baseTaxAmount` | number | Tax recalculated for the posted destination, with `formattedTaxAmount` alongside. |
| `taxTotal` / `formattedTaxTotal` | number, string | The same tax as the cart's running total. |
| `appliedTaxes` | array | The tax rates that made up that figure. Empty when no rate matches the destination. |
| `shippingAmount` / `baseShippingAmount` | number | The shipping charge, with `formattedShippingAmount` and the `*InclTax` twins. |
| `selectedShippingRate` / `selectedShippingRateTitle` | string | The rate the cart is currently priced against, once there is one. |
| `grandTotal` / `baseGrandTotal` | number | The total the estimate produces, with `formattedGrandTotal`. |
| `subtotal`, `discountAmount`, `couponCode`, `items` | — | Unchanged by the estimate; see [Get the Cart](/api/rest-api/shop/cart/get-cart) for the full field list. |

`shippingAddress` and `billingAddress` stay as they were — `null` on a cart with no saved addresses. The posted address is used for the calculation and then dropped, so do not read it back out of the response.

## What the Estimate Does and Does Not Change

It is not a pure read, and it is worth knowing exactly how far it reaches.

- **Tax is recalculated from the address you post.** The country, state and postcode are attached to the cart in memory as both the billing and the shipping address, the tax is worked out against them, and the cart's own saved addresses are untouched.
- **Totals are written to the cart.** Recollecting the totals saves them, so the cart row now carries the estimated tax, shipping amount and grand total. A later [Get the Cart](/api/rest-api/shop/cart/get-cart) recollects again from whatever the cart actually holds, which may give a different answer than the estimate did.
- **`shippingMethod` is saved.** When sent and the code exists, it becomes the cart's selected shipping method and survives the call. A code that does not exist is ignored rather than applied.
- **Carrier rates are not re-collected.** This call does not ask the carriers for fresh rates, so `shippingAmount` carries a figure only where the cart already holds rates for the selected method. Call [Get the Available Shipping Methods](/api/rest-api/shop/checkout/get-shipping-methods) first when the estimate has to show a delivery charge, and expect `0` on a cart whose rates have never been collected.

**The estimate is not binding on checkout.** It is a quote for display. Because the address is not saved and the rates are priced again when the shopper saves a real address and picks a method, the order's final tax and shipping are whatever checkout computes — never present the estimate as the price the shopper will pay.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `201` | The estimate, as the whole cart. |
| `400` | The address details are incomplete — `country`, `state` or `postcode` missing or empty. |
| `401` | A bearer cart token is required, or the storefront key header is missing (`missing_key`). |
| `403` | The storefront key is invalid or inactive (`invalid_key`), or the bearer may not act on this cart. |
| `422` | Validation error. |

A cart that the bearer token does not resolve to is reported as a problem document with status `401`, the same as on the other cart calls, even though this operation does not declare that status itself.

```json
{
  "type": "/errors/401",
  "title": "Unauthorized",
  "status": 401,
  "detail": "Authentication token is required"
}
```

## Related Resources

- [Get the Cart](/api/rest-api/shop/cart/get-cart) — the cart the estimate is calculated from and returned as
- [Get the Available Shipping Methods](/api/rest-api/shop/checkout/get-shipping-methods) — the rate codes `shippingMethod` takes, and the call that collects them
- [Save the Billing and Shipping Addresses](/api/rest-api/shop/checkout/set-billing-address) — the checkout step that does save an address
- [Get Countries](/api/rest-api/shop/countries/get-countries) — country codes for `country`
- [Get Country States](/api/rest-api/shop/countries/get-country-states) — state codes for `state`
- [Cart Workflow](/api/workflows/shop/cart) — where the estimate fits in a cart page
