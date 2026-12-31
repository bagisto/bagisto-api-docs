---
outline: false
examples:
  - id: customer-login
    title: Customer Login
    description: Authenticate a customer with email and password.
    query: |
      mutation createCustomerSession(
        $email: String!
        $password: String!
      ) {
        createCustomerSession(
          input: {
            email: $email
            password: $password
          }
        ) {
          customerSession {
            id
            _id
            accessToken
            token
            success
            message
          }
        }
      }
    variables: |
      {
          "email": "john.doe@example.com",
          "password": "SecurePass@123"
      }
    response: |
      {
        "data": {
          "createCustomerSession": {
            "customerSession": {
              "id": "1",
              "_id": 1,
              "accessToken": "OOxDk2s06JCndg5FHb8WbfF6ZR8jGq23168m9gm37J9Cmz4xah8B8AFK0Cp95x...",
              "token": "1|xy56RHXcttcDnimTHVEGIeyxzMKAWX6MyICCsZTA7dc...",
              "success": true,
              "message": "You have logged in successfully"
            }
          }
        }
      }

  - id: customer-login-with-device-token
    title: Customer Login with Device Token
    description: Authenticate a customer with email, password and an FCM device token. Only applicable if the Bagisto Push Notification package is installed.
    query: |
      mutation createCustomerSession(
        $email: String!
        $password: String!
        $deviceToken: String!
      ) {
        createCustomerSession(
          input: {
            email: $email
            password: $password
            deviceToken: $deviceToken
          }
        ) {
          customerSession {
            id
            _id
            accessToken
            token
            success
            message
          }
        }
      }
    variables: |
      {
          "email": "john.doe@example.com",
          "password": "SecurePass@123",
          "deviceToken": "your_fcm_device_token"
      }
    response: |
      {
        "data": {
          "createCustomerSession": {
            "customerSession": {
              "id": "1",
              "_id": 1,
              "accessToken": "OOxDk2s06JCndg5FHb8WbfF6ZR8jGq23168m9gm37J9Cmz4xah8B8AFK0Cp95x...",
              "token": "1|xy56RHXcttcDnimTHVEGIeyxzMKAWX6MyICCsZTA7dc...",
              "success": true,
              "message": "You have logged in successfully"
            }
          }
        }
      }
---

# Log In with Email and Password

Authenticate a customer account with email and password.

The `deviceToken` field applies only when the [Bagisto Push Notification](https://bagisto.com/en/extensions/push-notifications-for-bagisto/) package is installed. Pass the FCM device token here to associate the device with the customer session for push notification delivery. If the package is not installed, this field can be omitted.

## Arguments

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `email` | String | ✅ Yes | Customer's email address |
| `password` | String | ✅ Yes | Customer's password |
| `deviceToken` | String | ❌ No | FCM device token for push notifications. Only required if the [Bagisto Push Notification](https://bagisto.com/en/extensions/push-notifications-for-bagisto/) package is installed. |
| `deviceName` | String | ❌ No | Label stored against the issued token, to identify the device later |
| `clientType` | String | ❌ No | Client the session is created for |
| `guestCartToken` | String | ❌ No | Token of a guest cart to merge into the customer's cart on login |

## Response

| Field | Type | Description |
|-------|------|-------------|
| `customerSession` | createCustomerSessionPayloadData | The session created for the authenticated customer |
| `token` | String | **The authentication credential** (format `<id>\|<secret>`). Send as `Authorization: Bearer <token>` |
| `accessToken` | String | Access token issued for the session |
| `accessTokenExpiresAt` | String | When the access token stops being accepted |
| `refreshToken` | String | Token used to obtain a new access token |
| `refreshTokenExpiresAt` | String | When the refresh token stops being accepted |
| `expiresIn` | Int | Lifetime of the access token in seconds |
| `tokenType` | String | Token scheme to use in the `Authorization` header |
| `cartId` | String | Cart merged into the customer account at login, when a guest cart token was sent |
| `customer` | Customer | The authenticated customer |
| `message` | String | Success or error message |
| `success` | Boolean | Login success status |

::: warning Removed in v3.0.0-beta1
`apiToken` is gone from the login payload and from the `Customer` type. Selecting it now fails validation — use `accessToken` or `token` instead.
:::

## Token Usage

Once logged in, use the `token` in the `Authorization` header for authenticated requests:

```
Authorization: Bearer <token>
```
e.g.
```
"Authorization": "Bearer 220|KZhQuUwUzb6Z7j....."
```

## Error Responses

```json
{
  "errors": {
    "email": ["Invalid email or password."]
  }
}
```

## Related Documentation

- [Customer Registration](/api/graphql-api/shop/mutations/customer-registration)
- [Customer Logout](/api/graphql-api/shop/mutations/customer-logout)
- [Authentication Guide](/api/graphql-api/authentication)
