---
outline: false
examples:
  - id: remove-cart-item
    title: Remove an Item from the Cart
    description: Remove a single line from the cart. The cart is identified by its token, the line by the cart-item id in the path.
    request: |
      DELETE /api/shop/cart/items/369
      Accept: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer 62f2b3f5-a455-4c78-93ba-eabca63d32ec
    response: |
      HTTP/1.1 200 OK

      {
        "id": 506,
        "cartToken": "62f2b3f5-a455-4c78-93ba-eabca63d32ec",
        "customerId": null,
        "channelId": 1,
        "itemsCount": 0,
        "items": [],
        "subtotal": 0,
        "discountAmount": 0,
        "taxAmount": 0,
        "shippingAmount": 0,
        "grandTotal": 0,
        "formattedSubtotal": "$0.00",
        "formattedGrandTotal": "$0.00",
        "couponCode": null,
        "success": true,
        "message": "Item removed from cart successfully"
      }
    commonErrors:
      - error: 400 Bad Request — The item is not in the cart
        cause: The id in the path names no line on this cart — often a product id was used
        solution: Use the id of the cart line from items[].id, not the product id
      - error: 401 Unauthorized — Authentication token is required
        cause: No cart or customer token was sent as the Bearer token
        solution: Send the cartToken from Create Cart, or a logged-in customer's token

  - id: remove-cart-items
    title: Remove Several Items from the Cart
    description: Remove more than one line in a single call. A separate endpoint, taking an array of cart-item ids under itemIds.
    request: |
      POST /api/shop/cart/items/mass-delete
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer 62f2b3f5-a455-4c78-93ba-eabca63d32ec

      {
        "itemIds": [370, 371]
      }
    response: |
      HTTP/1.1 201 Created

      {
        "id": 506,
        "cartToken": "62f2b3f5-a455-4c78-93ba-eabca63d32ec",
        "itemsCount": 0,
        "items": [],
        "subtotal": 0,
        "grandTotal": 0,
        "formattedGrandTotal": "$0.00",
        "couponCode": null,
        "success": true,
        "message": "Items removed from cart successfully"
      }
    commonErrors:
      - error: 400 Bad Request — Missing/empty itemIds, or items not in cart
        cause: The array was missing or empty, or an id names no line on this cart
        solution: Send itemIds as a non-empty array of items[].id values from the cart payload

---

# Remove Cart Item

Remove one line from the cart, or several in a single call.

## Endpoints

| Purpose | Method & Path | Where the id goes |
|---------|---------------|-------------------|
| Remove one line | `DELETE /api/shop/cart/items/{id}` | `{id}` in the path, no request body |
| Remove several lines | `POST /api/shop/cart/items/mass-delete` | `itemIds` (array of integers) in the body |

Both take the **cart line** id from `items[].id` on the cart payload, never the product id. An id that names no line on the cart is rejected with `400`.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Bulk route only | `application/json` — the single-item route carries no body |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | The cart's own token as a Bearer token, or a logged-in customer's token. |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | The cart line to remove, from `items[].id`. Only on `DELETE /api/shop/cart/items/{id}`. |

## Request Body

`DELETE /api/shop/cart/items/{id}` takes no request body. For the bulk route:

```json
{
  "itemIds": [370, 371]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `itemIds` | array | Yes | Cart line ids. An empty array is rejected. |

## Response

`200 OK` on the single-item route, `201 Created` on the bulk route, each carrying the whole recalculated cart — the same object [Get the Cart](/api/rest-api/shop/cart/get-cart) returns, plus `success` and `message`.

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true` when the line or lines were removed. |
| `message` | string | `Item removed from cart successfully`, or the plural form on the bulk route. |
| `items` | array | The remaining lines. Empty once the last one is gone. |
| `grandTotal` and the other totals | number | Recalculated after the removal. |

Removing the last line leaves an empty cart rather than deleting it — the same `cartToken` keeps working, so the shopper can carry on adding.

## Use Cases

- **"Remove" on a cart line** — call the line's own URL and re-render from the returned cart; no follow-up fetch is needed.
- **"Clear cart"** — collect every `items[].id` and send them to the bulk route in one call instead of looping the singular one.
- **Remove out-of-stock lines before checkout** — the bulk route takes exactly the ids a stock check flagged.

## Best Practices

- **Send the cart line id, not the product id** — they differ, and a product id usually matches no line, so the call is rejected with `400`.
- **Match the shape to the route** — the id travels in the path on the single-item route and as `itemIds` in the body on the bulk one.
- **Re-render from the response** — it is the full recalculated cart, including totals and any coupon still applied.
- **Do not recreate the cart after removing everything** — the token stays valid on an empty cart.

## Related Resources

- [Get the Cart](/api/rest-api/shop/cart/get-cart) — read the current items and recalculated totals
- [Add a Product to the Cart](/api/rest-api/shop/cart/add-to-cart) — add a product of any type to the cart
- [Change the Quantity of a Cart Item](/api/rest-api/shop/cart/update-cart-item) — change a line's quantity
