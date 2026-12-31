---
outline: false
examples:
  - id: move-to-wishlist
    title: Move Cart Items to the Wishlist
    description: Move one or more cart lines to the signed-in customer's wishlist in a single call. The answer is the updated cart, not the wishlist.
    request: |
      curl -X POST "http://localhost/api/shop/cart/items/move-to-wishlist" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0eXAiOiJjdXN0b21lcl9hY2Nlc3MiLCJzdWIiOjE1Mjl9.c2lnbmF0dXJl" \
        -d '{
          "itemIds": [370, 371]
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "id": 506,
        "cartToken": null,
        "customerId": 1529,
        "channelId": 1,
        "itemsCount": 0,
        "itemsQty": 0,
        "items": [],
        "subtotal": 0,
        "discountAmount": 0,
        "taxAmount": 0,
        "shippingAmount": 0,
        "grandTotal": 0,
        "formattedSubtotal": "$0.00",
        "formattedGrandTotal": "$0.00",
        "couponCode": null,
        "isGuest": false
      }
    commonErrors:
      - error: 400 Bad Request
        cause: itemIds is missing, empty or not an array
        solution: Send itemIds as a non-empty array of items[].id values from the cart payload.
      - error: 401 Unauthorized
        cause: No bearer token was sent, or the X-STOREFRONT-KEY header is missing
        solution: Send the storefront key and the signed-in customer's access token.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or the bearer may not act on this cart
        solution: Send a valid X-STOREFRONT-KEY and the token of the customer who owns the cart.
      - error: 404 Not Found
        cause: The bearer token names no cart
        solution: Create a cart with POST /api/shop/cart, or read the customer's cart first with GET /api/shop/cart.

  - id: move-to-wishlist-quantities
    title: Move Items with Chosen Quantities
    description: quantities runs positionally alongside itemIds and sets the quantity recorded on each wishlist entry. The cart line itself leaves the cart in full either way.
    request: |
      curl -X POST "http://localhost/api/shop/cart/items/move-to-wishlist" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0eXAiOiJjdXN0b21lcl9hY2Nlc3MiLCJzdWIiOjE1Mjl9.c2lnbmF0dXJl" \
        -d '{
          "itemIds": [370, 371],
          "quantities": [1, 2]
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "id": 506,
        "customerId": 1529,
        "itemsCount": 0,
        "items": [],
        "subtotal": 0,
        "grandTotal": 0,
        "formattedGrandTotal": "$0.00",
        "couponCode": null,
        "isGuest": false
      }

---

# Move Cart Items to the Wishlist

Moves the given lines out of the cart of the bearer token and into the signed-in customer's wishlist — the "save for later" action on a cart page. Several lines move in one call, and the cart comes back recalculated without them.

Item ids are the **cart line** ids from `items[].id`, scoped to the current cart, never product ids and never wishlist ids.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/cart/items/move-to-wishlist` | POST |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | The signed-in customer's Bearer token |
| `Accept` | No | `application/json` |
| `X-Locale` | No | Locale code. Defaults to the channel's default locale. |
| `X-Channel` | No | Channel code. Defaults to the current channel. |
| `X-Currency` | No | Currency code. Changes the `formatted*` amounts. |

**A customer token is required here**, unlike most of the Cart area. This call and [Merge a Guest Cart into the Customer Cart](/api/rest-api/shop/cart/merge-cart) are the two cart operations whose declared security lists the customer token alone, with no guest cart token: a wishlist belongs to a customer, and a guest cart has no customer to own the entries this call creates. Sign the shopper in first, or merge the guest cart into the customer's cart after login, and move the lines from there.

## Request Body

```json
{
  "itemIds": [370, 371],
  "quantities": [1, 2]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `itemIds` | array of integers | Yes | Cart line ids from `items[].id`. A missing, empty or non-array value is rejected. |
| `quantities` | array of integers | No | The quantity to record on each wishlist entry, minimum `1`. Runs **positionally** against `itemIds`; any position without a value defaults to `1`. |

`quantities` does not split a line. Whatever quantity it records on the wishlist, the cart line is removed from the cart in full — there is no partial move that leaves units behind. Send a shorter `quantities` array, or none at all, when every entry should be saved as one unit.

Where the customer's wishlist already holds the same product with the same options, the quantity is added to that entry instead of a second one being created.

## Response Fields

`201 Created`, carrying the **updated cart** — the same object [Get the Cart](/api/rest-api/shop/cart/get-cart) returns, as a bare object with no wrapper.

| Field | Type | Description |
|-------|------|-------------|
| `items` | array | The lines still in the cart. Empty once the last one has been moved. |
| `itemsCount` / `itemsQty` | integer | Lines and units remaining. |
| `subtotal`, `taxAmount`, `discountAmount`, `grandTotal` | number | Recalculated without the moved lines, each with its `formatted*` twin. |
| `couponCode` | string | Still applied, if the lighter cart still qualifies for it. |

Two things the response is **not**: it is not the wishlist, and it is not a count of what moved. Nothing in the payload names the wishlist entries that were created, so read them back with [List the Customer's Wishlist Items](/api/rest-api/shop/wishlist/list) when the "saved for later" panel has to be re-rendered. The name of the call describes where the items went, not what comes back — the same trap as its GraphQL twin, where `moveItemsToWishlistCart` answers under the payload key `cart` while `moveToCartWishlist` answers under `wishlist`. Never infer the shape from the direction of the data.

This write adds no `success` or `message`, so take the `201` status as the confirmation.

Moving the last line out can leave the cart row removed rather than emptied. The response then still carries the cart's `id`, with an empty `items` array and every total at `0`.

## An Item Id That Is Not in the Cart

The declared responses describe `400` for invalid item ids and `404` for items that were not found, but the code behaves differently and the code is what ships: an id that names no line on the current cart is **skipped silently**. The call still answers `201` with the cart unchanged for that id, and nothing in the payload reports the miss.

The validation that does fire is on the field itself — a missing, empty or non-array `itemIds` is rejected with `400` before any line is touched.

So do not treat `201` as proof that everything moved. Compare `itemsCount`, or the `items[].id` values, against what you sent, and re-read the wishlist when the result matters. Sending ids straight from the cart payload you last rendered is the way to avoid the case entirely.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `201` | The updated cart, after its items were moved. |
| `400` | Item ids are missing or invalid. |
| `401` | A bearer cart token is required, or the storefront key header is missing (`missing_key`). |
| `403` | The storefront key is invalid or inactive (`invalid_key`), or the bearer may not act on this cart. |
| `404` | The cart or its items were not found. In practice this is the cart: an unknown item id is skipped rather than reported. |
| `422` | Validation error. |

A missing bearer token is reported as a problem document:

```json
{
  "type": "/errors/401",
  "title": "Unauthorized",
  "status": 401,
  "detail": "Authentication token is required. Please provide the token in the Authorization header as \"Bearer <token>\""
}
```

## Related Resources

- [Get the Cart](/api/rest-api/shop/cart/get-cart) — the `items[].id` values this call takes, and the payload it answers with
- [Remove Cart Item](/api/rest-api/shop/cart/remove-cart-item) — drop lines instead of saving them; the bulk route takes the same `itemIds` list
- [List the Customer's Wishlist Items](/api/rest-api/shop/wishlist/list) — read back the entries this call created
- [Move a Wishlist Item to the Cart](/api/rest-api/shop/wishlist/move-to-cart) — the journey back, one item at a time
- [Merge a Guest Cart into the Customer Cart](/api/rest-api/shop/cart/merge-cart) — give a guest cart an owner before moving lines to a wishlist
- [Cart Workflow](/api/workflows/shop/cart) — where the move fits in a cart page
