---
outline: false
examples:
  - id: set-payment-method
    title: Set Payment Method
    description: Set the payment method for a cart.
    query: |
      mutation setPaymentMethodCart(
          $paymentMethod: String!,
          $successUrl: String,
          $failureUrl: String,
          $cancelUrl: String
      ) {
        setPaymentMethodCart(
          input: {
              paymentMethod: $paymentMethod,
              paymentSuccessUrl: $successUrl,
              paymentFailureUrl: $failureUrl,
              paymentCancelUrl: $cancelUrl
          }
        ) {
          cart {
            success
            message
            paymentGatewayUrl
            paymentData
          }
        }
      }
    variables: |
      {
          "paymentMethod": "moneytransfer",
          "successUrl": "https://myapp.com/payment/success",
          "failureUrl": "https://myapp.com/payment/failure",
          "cancelUrl": "https://myapp.com/payment/cancel"
      }
    response: |
      {
          "data": {
              "setPaymentMethodCart": {
                  "cart": {
                      "success": true,
                      "message": "Payment method saved successfully",
                      "paymentGatewayUrl": null,
                      "paymentData": null
                  }
              }
          }
      }
---

# Select the Payment Method

Set the payment method for a cart.

The `setPaymentMethodCart` mutation accepts only the payment method code and its redirect URLs, and answers under the `cart` payload key. Address and shipping-method fields are no longer part of this mutation — set them with [Set Checkout Address](/api/graphql-api/shop/mutations/set-billing-address) and [Set Shipping Method](/api/graphql-api/shop/mutations/set-shipping-method) first.

## Authentication

This query supports both authenticated customers and guest users:

- **Authenticated customers**: Provide a valid customer authentication token in the `Authorization` header. Obtain this token via the [Customer Login API](/api/graphql-api/shop/mutations/customer-login).
- **Guest users**: Provide the Guest Cart Token `cartToken` obtained from the [Create Cart mutation](/api/graphql-api/shop/mutations/create-cart).

```
Authorization: Bearer <accessToken>
```


## Arguments

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `paymentMethod` | String | ✅ Yes | Payment method code (e.g., moneytransfer, paypal) |
| `successUrl` | String | ❌ No | URL to redirect on successful payment |
| `failureUrl` | String | ❌ No | URL to redirect on failed payment |
| `cancelUrl` | String | ❌ No | URL to redirect on cancelled payment |

## Response

| Field | Type | Description |
|-------|------|-------------|
| `success` | Boolean | Success status |
| `message` | String | Success or error message |
| `paymentGatewayUrl` | String \| null | Payment gateway URL for external payment processing |
| `paymentData` | String \| null | Additional payment data if required |
| `paymentMethod` | String | Payment method code saved on the cart |
| `paymentRedirectUrl` | String \| null | URL the customer is redirected to for payment |
| `cartToken` | String | Token of the cart the method was saved on |
| `id` | String | API resource identifier |
| `_id` | Int | Cart identifier |

## Common Payment Method Codes

| Code | Description |
|------|-------------|
| `moneytransfer` | Money Transfer |
| `paypal` | PayPal |
| `stripe` | Stripe |
| `bank_transfer` | Bank Transfer |
| `cash_on_delivery` | Cash on Delivery (COD) |

## Prerequisites

- Billing address must be set
- Shipping method must be selected
- Payment method must be enabled in store

## Validation Rules

- Payment method code must be valid and enabled
- Payment method must be available for the customer's country
- Redirect URLs must be valid if provided
- Cart must have items
- All previous checkout steps must be completed

## Error Responses

```json
{
  "errors": {
    "paymentMethod": ["Invalid or unavailable payment method."],
    "successUrl": ["The success URL must be a valid URL."],
    "billingAddress": ["Billing address must be set first."],
    "shippingMethod": ["Shipping method must be set first."]
  }
}
```

## Related Documentation

- [Get Payment Methods](/api/graphql-api/shop/queries/get-payment-methods)
- [Set Billing Address](/api/graphql-api/shop/mutations/set-billing-address)
- [Place Order](/api/graphql-api/shop/mutations/place-order)
