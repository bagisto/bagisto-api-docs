---
outline: false
apiType: rest
examples:
  - id: admin-cart-remove-item
    title: Remove a Single Cart Item
    description: Remove a single line item from the draft cart. The cart id and the item id both travel in the path, and the request carries no body.
    query: |
      curl -X DELETE "https://your-domain.com/api/admin/carts/314/items/6711" \
        -H "Authorization: Bearer <token>"
    response: |
      {
        "id": 314,
        "itemsCount": 0,
        "items": [],
        "success": true,
        "message": "Item removed from cart."
      }
    commonErrors:
      - error: Not Found (404)
        cause: No cart has this id
        solution: Verify the cart id, and create a draft cart first when there is none.
      - error: Forbidden (403)
        cause: Cart is an active storefront cart
        solution: Use a draft cart (is_active = 0)
---

# Remove a Single Cart Item

Removes a single line item from the draft cart. The endpoint returns the
**full updated cart** (HTTP 200), not 204 — the client can reuse it without a
follow-up GET.

A removal the cart refuses — an item id that belongs to another cart, say — also
answers 200, with `success` set to `false` and the reason in `message`. Read
`success` rather than the status code to tell the two apart.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/carts/{id}/items/{item_id}` | DELETE |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | The draft cart's id. |
| `itemId` | integer | Yes | The cart item to remove. |
