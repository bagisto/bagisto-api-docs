---
outline: false
examples:
  - id: get-customer-profile
    title: Get Customer Profile
    description: Retrieve the authenticated customer's profile information.
    query: |
      query customerProfile {
        customerProfile {
          id
          firstName
          lastName
          email
          dateOfBirth
          gender
          phone
          status
          subscribedToNewsLetter
          isVerified
          image
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "customerProfile": {
            "id": "/api/shop/customer-profiles/122",
            "firstName": "John",
            "lastName": "Doe",
            "email": "john.doe@example.com",
            "dateOfBirth": "1990-01-15",
            "gender": "Male",
            "phone": "5550123",
            "status": "1",
            "subscribedToNewsLetter": true,
            "isVerified": "1",
            "image": null
          }
        }
      }
---

# Get the Customer Profile

Retrieve the authenticated customer's profile information.

## Authentication

 This query requires a valid customer authentication token in the `Authorization` header. Use the [Customer Login API](/api/graphql-api/shop/mutations/customer-login) to retrieve the token.

```
Authorization: Bearer <accessToken>
```

## Arguments

The `customerProfile` query takes no arguments — it always resolves the customer the request is authenticated as. A customer cannot be read by id.

## Response

`customerProfile` returns a `CustomerProfile`.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | Customer profile resource identifier |
| `_id` | `String` | Numeric customer id |
| `firstName` | `String` | First name |
| `lastName` | `String` | Last name |
| `email` | `String` | Email address |
| `dateOfBirth` | `String` | Date of birth (YYYY-MM-DD) |
| `gender` | `String` | Gender (male/female/other) |
| `phone` | `String` | Phone number |
| `image` | `String` | Profile image URL, when one is uploaded |
| `status` | `String` | Account status |
| `isVerified` | `String` | Whether the email address has been verified |
| `isSuspended` | `String` | Whether the account is suspended |
| `subscribedToNewsLetter` | `Boolean` | Newsletter subscription state |
| `customerGroupId` | `Int` | Customer group id |
| `customerGroupCode` | `String` | Customer group code |
| `customerGroupName` | `String` | Customer group name |
| `success` | `Boolean` | Whether the profile was read successfully |
| `message` | `String` | Message describing the result |

## Use Cases

- Display customer account information
- Show profile on account dashboard
- Verify customer information
- Pre-fill form fields

## Error Responses

```json
{
  "errors": {
    "authentication": ["Unauthenticated. Please login to perform this action"]
  }
}
```

## Related Documentation

- [Update Customer Profile](/api/graphql-api/shop/mutations/update-customer-profile)
- [Get Customer Orders](/api/graphql-api/shop/queries/get-customer-orders)
- [Get Customer Addresses](/api/graphql-api/shop/queries/get-customer-addresses)
