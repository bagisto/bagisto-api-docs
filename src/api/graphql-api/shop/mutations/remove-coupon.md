---
outline: false
examples:
  - id: remove-coupon
    title: Remove Coupon
    description: Remove an applied coupon code from the cart.
    query: |
      mutation removeCouponCart {
        removeCouponCart(input: {}) {
          cart {
            id 
            discountAmount
            grandTotal
          }
        }
      } 
    response: |
      {
        "data": {
          "removeCouponCart": {
            "cart": {
              "id": "5163",
              "discountAmount": 0,
              "grandTotal": 5000
            }
          }
        }
      }
---

# Remove the Coupon from the Cart

Remove an applied coupon code from the cart.

## Authentication

This mutation supports both authenticated customers and guest users:

- **Authenticated customers**: Provide a valid customer authentication token in the `Authorization` header. Obtain this token via the [Customer Login API](/api/graphql-api/shop/mutations/customer-login).
- **Guest users**: Provide the Guest Cart Token `cartToken` obtained from the [Create Cart mutation](/api/graphql-api/shop/mutations/create-cart).

```
Authorization: Bearer <accessToken>
```
 
## Arguments

`removeCouponCart` drops whichever coupon the current cart carries, so it takes no cart-specific arguments — send `input: {}`.

| Argument | Type | Description |
|----------|------|-------------|
| `clientMutationId` | `String` | Arbitrary string echoed back in the payload. |

## Response

| Field | Type | Description |
|-------|------|-------------|
| `cart` | `removeCouponCartPayloadData` | Updated cart without coupon |
| `cart.message` | String | Success or error message |
| `cart.success` | Boolean | Removal success status |

## Cart Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | String | Cart ID |
| `couponCode` | String | Coupon code (null if removed) |
| `discountAmount` | Float | Discount amount (0 if removed) |
| `grandTotal` | Float | Cart total without discount |

## Behavior

- Removes the applied coupon from the cart
- Recalculates cart totals
- Discount is no longer applied
- Cart becomes valid again without coupon requirement

## Error Responses

```json
{
  "errors": [
    {
      "message": "No coupon is currently applied to this cart."
    }
  ]
}
```

## Related Documentation

- [Apply Coupon](/api/graphql-api/shop/mutations/apply-coupon)
- [Get Cart](/api/graphql-api/shop/queries/get-cart)
- [Create Cart](/api/graphql-api/shop/mutations/create-cart)
