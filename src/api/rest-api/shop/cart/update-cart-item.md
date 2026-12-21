---
outline: false
examples:
  - id: update-cart-item
    title: Change the Quantity of a Cart Item
    description: Change the quantity of a cart line. The line id goes in the path; quantity is the only body field.
    request: |
      curl -X PUT "http://localhost/api/shop/cart/items/358" \
        -H "Content-Type: application/json" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer 62f2b3f5-a455-4c78-93ba-eabca63d32ec" \
        -d '{
              "quantity": 3
            }'
    response: |
      HTTP/1.1 200 OK

      {
        "id": 495,
        "cartToken": "62f2b3f5-a455-4c78-93ba-eabca63d32ec",
        "itemsCount": 1,
        "items": [
          {
            "id": 358,
            "cartId": 495,
            "productId": 2,
            "name": "Blossom Breeze Cotton Printed Short Skirt",
            "sku": "ws-blossom-skirt",
            "quantity": 3,
            "price": 24.99,
            "total": 74.97,
            "formattedPrice": "$24.99",
            "formattedTotal": "$74.97",
            "type": "simple",
            "canChangeQty": true
          }
        ],
        "subtotal": 74.97,
        "discountAmount": 0,
        "taxAmount": 0,
        "shippingAmount": 0,
        "grandTotal": 74.97,
        "formattedSubtotal": "$74.97",
        "formattedGrandTotal": "$74.97",
        "couponCode": null,
        "isGuest": true
      }
    commonErrors:
      - error: 400 Bad Request — Missing quantity, or item not in cart
        cause: quantity was missing or sent as 0, or the id in the path names no line on this cart — often a product id was sent instead
        solution: Send a quantity of 1 or more, and take the id from items[].id on the cart payload. Use Remove Cart Item to take the line out entirely
      - error: 401 Unauthorized — Authentication token is required
        cause: No cart or customer token was sent as the Bearer token
        solution: Send the cartToken from Create Cart, or a logged-in customer's token

---

# Change the Quantity of a Cart Item

Change the quantity of a line already in the cart.

## Endpoint

```
PUT /api/shop/cart/items/{id}
```

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | The **cart line** id from `items[].id` — not the product id. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | The cart's own token as a Bearer token, or a logged-in customer's token. |

## Request Body

```json
{
  "quantity": 4
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `quantity` | integer | Yes | New quantity. Must be 1 or more. |

`quantity` is the only field the endpoint reads, and the check rejects `0` as well as a missing value. Removing a line is a separate call, [Remove Cart Item](/api/rest-api/shop/cart/remove-cart-item), not a quantity of zero.

Product options cannot be changed here. To switch a variant or an option selection, remove the line and add the product again with the new choice.

## Response

`200 OK` carrying the whole recalculated cart — the same object [Get the Cart](/api/rest-api/shop/cart/get-cart) returns, plus `success` and `message`.

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true` when the call completed. |
| `message` | string | `Cart item updated successfully`. |
| `items[].quantity` | integer | The new quantity on the updated line. |
| `subtotal` / `grandTotal` and their `formatted*` twins | number / string | Recalculated totals. |

An id that names no line on this cart is rejected with `400`, so a wrong id is reported rather than silently ignored.

## Validation

| Rule | Result |
|------|--------|
| `quantity` present and at least 1, and the `{id}` names a line on the cart | Otherwise `400 Missing quantity, or item not in cart`. |
| A Bearer token identifies the cart | Otherwise `401 Authentication token is required`. |
| Requested quantity is available | Stock is enforced by the cart, which trims the line and reports the change in the returned totals. |

## Use Cases

- **Quantity stepper on the cart page** — send the new quantity and re-render from the returned cart.
- **"Move to 1 before checkout" flows** — the same call handles both increase and decrease.

## Best Practices

- **Re-render the line from `items`** — the response carries the quantity the cart settled on, which stock limits can lower.
- **Put the line id in the path, not the product id** — a product id normally matches no line and is rejected with `400`.
- **Use the remove endpoint for zero** — quantity `0` is rejected as a missing value.
- **Re-render totals from the response** — the payload is the full recalculated cart, so no follow-up fetch is needed.

## Related Resources

- [Get the Cart](/api/rest-api/shop/cart/get-cart) — read the current items and recalculated totals
- [Add a Product to the Cart](/api/rest-api/shop/cart/add-to-cart) — add a product of any type to the cart
- [Remove Cart Item](/api/rest-api/shop/cart/remove-cart-item) — remove one line, or several in one call
