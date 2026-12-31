---
outline: false
apiType: rest
examples:
  - id: admin-customer-wishlist
    title: Get a Customer's Wishlist
    description: The customer's wishlist — the right-sidebar "Wishlist Items" panel on the Create-Order screen.
    query: |
      curl -X GET "https://your-domain.com/api/admin/customers/19/wishlist-items" \
        -H "Authorization: Bearer <token>"
    variables: |
      {}
    response: |
      {
        "data": [
          {
            "id": 88, "productId": 2358, "sku": "test65",
            "name": "Classic Watch Hand",
            "price": 4000, "formattedPrice": "$4,000.00",
            "productImage": "http://localhost:8000/storage/product/2358/example.webp",
            "additional": null
          }
        ],
        "meta": { "currentPage": 1, "perPage": 1, "lastPage": 1, "total": 1, "from": 1, "to": 1 }
      }
---

# Get a Customer's Wishlist

The customer's full wishlist. Right-sidebar panel on the Create-Order screen.

| Endpoint | Method |
|----------|--------|
| `/api/admin/customers/{customer_id}/wishlist-items` | GET |

Permission: `customers.customers` (the customer menu).

## Response Fields

Returns the standard `{ data, meta }` envelope. Each row in `data`:

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Wishlist item ID. |
| `productId` | integer | The product. |
| `sku` | string | Product SKU. |
| `name` | string | Product name. |
| `price` | number | Unit price. |
| `formattedPrice` | string | Currency-formatted unit price. |
| `productImage` | string \| null | Product thumbnail URL for the badge. |
| `additional` | object \| null | Extra item attributes. |
| `type` | string | Product type. |
| `isSaleable` | boolean | Whether the product can be bought now. |
| `qtyAvailable` | integer | Quantity available for sale. |
| `isOptionsRequired` | boolean | `true` when the product needs options chosen before it can be added, so the panel opens its configuration. |

Requires an admin Bearer token.

For how the Create-Order helper panels fit together, see the [Create-Order Helpers overview](./create-order-helpers/index.md).
