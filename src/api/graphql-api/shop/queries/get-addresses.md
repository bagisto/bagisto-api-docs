---
outline: false
examples:
  - id: get-addresses
    title: Get the Cart Address
    description: Retrieve the address applied to the current checkout session — either the guest-entered address or the authenticated customer's selected checkout address.
    query: |
      query cartAddress {
        cartAddress {
          id
          _id
          cartToken
          customerId
          billingFirstName
          billingLastName
          billingCompanyName
          billingAddress
          billingCity
          billingState
          billingCountry
          billingPostcode
          billingEmail
          billingPhoneNumber
          billingVatId
          shippingFirstName
          shippingLastName
          shippingCompanyName
          shippingAddress
          shippingCity
          shippingState
          shippingCountry
          shippingPostcode
          shippingEmail
          shippingPhoneNumber
          success
          message
        }
      }
    response: |
      {
        "data": {
          "cartAddress": {
            "id": "/api/shop/cart-addresses/3025",
            "_id": 3025,
            "cartToken": "0c1d6cdb1dcbbf3f7b58e8f5d7d6a1f0",
            "customerId": 1,
            "billingFirstName": "John",
            "billingLastName": "Doe",
            "billingCompanyName": null,
            "billingAddress": "123 Main St",
            "billingCity": "Los Angeles",
            "billingState": "CA",
            "billingCountry": "US",
            "billingPostcode": "90001",
            "billingEmail": "john@example.com",
            "billingPhoneNumber": "2125551234",
            "billingVatId": null,
            "shippingFirstName": "John",
            "shippingLastName": "Doe",
            "shippingCompanyName": null,
            "shippingAddress": "123 Main St",
            "shippingCity": "Los Angeles",
            "shippingState": "CA",
            "shippingCountry": "US",
            "shippingPostcode": "90001",
            "shippingEmail": "john@example.com",
            "shippingPhoneNumber": "2125551234",
            "success": true,
            "message": null
          }
        }
      }
---

# Get the Billing and Shipping Addresses

Retrieve the address associated with the current checkout session.

The `cartAddress` query takes no arguments and returns a single `CartAddress` object holding both the billing and the shipping address of the active cart. It is not a connection: there are no `edges`, `node` or `pageInfo` wrappers, and the billing and shipping values sit side by side on one node rather than in two separate address records.

This query returns only the address applied to the **active checkout** — the one entered during guest checkout, or the one the signed-in customer selected for this order. It is not the customer's address book; read that with [Get Customer Addresses](/api/graphql-api/shop/queries/get-customer-addresses).

## Authentication

This query supports both authenticated customers and guest users:

- **Authenticated customers**: Provide a valid customer authentication token in the `Authorization` header. Obtain this token via the [Customer Login API](/api/graphql-api/shop/mutations/customer-login).
- **Guest users**: Provide the Guest Cart Token `cartToken` obtained from the [Create Cart mutation](/api/graphql-api/shop/mutations/create-cart).

```
Authorization: Bearer <accessToken>
```

## Response

| Field | Type | Description |
|-------|------|-------------|
| `id` | String | API resource identifier |
| `_id` | Int | Cart address identifier |
| `cartToken` | String | Token of the cart the address belongs to |
| `customerId` | Int | Customer the cart belongs to, `null` for a guest |
| `billingFirstName` | String | Billing first name |
| `billingLastName` | String | Billing last name |
| `billingCompanyName` | String | Billing company name |
| `billingAddress` | String | Billing street address |
| `billingCity` | String | Billing city |
| `billingState` | String | Billing state/province |
| `billingCountry` | String | Billing country code |
| `billingPostcode` | String | Billing postal/zip code |
| `billingEmail` | String | Billing email address |
| `billingPhoneNumber` | String | Billing phone number |
| `billingVatId` | String | Billing VAT identifier |
| `shippingFirstName` | String | Shipping first name |
| `shippingLastName` | String | Shipping last name |
| `shippingCompanyName` | String | Shipping company name |
| `shippingAddress` | String | Shipping street address |
| `shippingCity` | String | Shipping city |
| `shippingState` | String | Shipping state/province |
| `shippingCountry` | String | Shipping country code |
| `shippingPostcode` | String | Shipping postal/zip code |
| `shippingEmail` | String | Shipping email address |
| `shippingPhoneNumber` | String | Shipping phone number |
| `success` | Boolean | Whether the address could be read |
| `message` | String | Message describing the result |

## Use Cases

- Confirm the address applied to the current checkout session
- Display the selected address on the order review/summary page
- Verify guest checkout address before placing the order

## Related Documentation

- [Get Customer Addresses](/api/graphql-api/shop/queries/get-customer-addresses)
- [Set Checkout Address](/api/graphql-api/shop/mutations/set-billing-address)
- [Set Shipping Method](/api/graphql-api/shop/mutations/set-shipping-method)
