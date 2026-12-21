---
outline: false
examples:
  - id: customer-verify-token
    title: Verify a Customer Session
    description: Check whether the authenticated customer's session is still valid.
    query: |
      mutation verifyCustomerSession {
        verifyCustomerSession(input: {}) {
          customerSession {
            id
            _id
            isValid
            sessionId
            sessionExpiresAt
            email
            firstName
            lastName
            message
          }
        }
      }
    response: |
      {
        "data": {
          "verifyCustomerSession": {
            "customerSession": {
              "id": "1",
              "_id": 1,
              "isValid": true,
              "sessionId": "1",
              "sessionExpiresAt": "2026-01-15 10:30:00",
              "email": "john.doe@example.com",
              "firstName": "John",
              "lastName": "Doe",
              "message": "Token is valid"
            }
          }
        }
      }
---

# Verify Customer Bearer Token

Check whether the session behind the supplied customer token is still valid, and read the customer it belongs to.

## Request Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `Authorization` | String | ✅ Yes | Customer login token use as Bearer Token |
| `X-STOREFRONT-KEY` | String | ✅ Yes | Storefront API key for authentication |
 
## Response

| Field | Type | Description |
|-------|------|-------------|
| `customerSession` | verifyCustomerSessionPayloadData | The verified session |
| `isValid` | Boolean | Whether the session is still valid |
| `sessionId` | String | Identifier of the session the token belongs to |
| `sessionExpiresAt` | String | When the session expires |
| `email` | String | Email of the customer the session belongs to |
| `firstName` | String | First name of that customer |
| `lastName` | String | Last name of that customer |
| `message` | String | Success or error message |

## Use Cases

- Check user login or not
- Customer token is valid or not
- Account activation

## Error Responses

```json
{
  "errors": {
    "token": ["Unauthenticated. Please login to perform this action"]
  }
}
```
 
## Related Documentation

- [Customer Registration](/api/graphql-api/shop/mutations/customer-registration)
- [Authentication Guide](/api/graphql-api/authentication)
