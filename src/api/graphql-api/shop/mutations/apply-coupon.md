---
outline: false
examples:
  - id: apply-coupon-to-cart
    title: Apply Coupon Code to Cart
    description: Apply a valid coupon code to reduce cart total.
    query: |
      mutation applyCouponCart (
          $couponCode: String!
      ) {
        applyCouponCart(input: {
          couponCode: $couponCode
        }) {
          cart {
            id            
            discountAmount
            grandTotal
          }
        }
      }
    variables: |
      {
        "couponCode": "BIRTHDAY20"
      }
    response: |
      {
        "data": {
          "applyCouponCart": {
            "cart": {
              "id": "5163",
              "discountAmount": 200,
              "grandTotal": 4800
            }
          }
        }
      }
    commonErrors:
      - error: INVALID_COUPON
        cause: Coupon code does not exist
        solution: Verify coupon code spelling
      - error: COUPON_EXPIRED
        cause: Coupon validity period has ended
        solution: Use an active coupon
      - error: MINIMUM_ORDER_NOT_MET
        cause: Cart total doesn't meet minimum requirement
        solution: Add more items to cart
---

# Apply a Coupon to the Cart

## About

The `applyCouponCart` mutation applies a promotional coupon code to a shopping cart. Use this mutation to:

- Apply discount codes to reduce cart total
- Enable promo/coupon code functionality
- Implement "Apply Coupon" features on cart page
- Validate coupon eligibility
- Display discount calculations
- Support promotional campaigns

This mutation validates coupon code, checks eligibility conditions, and recalculates cart totals with applied discount.

## Authentication

This mutation supports both authenticated customers and guest users:

- **Authenticated customers**: Provide a valid customer authentication token in the `Authorization` header. Obtain this token via the [Customer Login API](/api/graphql-api/shop/mutations/customer-login).
- **Guest users**: Provide the Guest Cart Token `cartToken` obtained from the [Create Cart mutation](/api/graphql-api/shop/mutations/create-cart).

```
Authorization: Bearer <accessToken>
```

## Arguments

| Argument | Type | Description |
|----------|------|-------------|
| `couponCode` | `String` | Promotional coupon code to apply. |
| `clientMutationId` | `String` | Arbitrary string echoed back in the payload. |

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `cart` | `applyCouponCartPayloadData` | The recalculated cart. |
| `cart.id` | `ID!` | id of the cart. |
| `cart.couponCode` | `String` | The coupon code now applied. |
| `cart.discountAmount` | `Float` | Total discount from all applied coupons. |
| `cart.grandTotal` | `Float` | Recalculated cart total with discount. | 
| `errors` | `[ErrorMessage!]` | Validation errors if application failed. |

