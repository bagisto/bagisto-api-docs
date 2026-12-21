---
outline: false
examples:
  - id: register-customer
    title: Register a New Customer
    description: Create a new customer account with complete profile information.
    request: |
      POST /api/shop/customers
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy

      {
        "firstName": "John",
        "lastName": "Doe",
        "gender": "Male",
        "dateOfBirth": "1990-01-15",
        "phone": "5550123",
        "email": "john.doe@example.com",
        "password": "SecurePass@123",
        "confirmPassword": "SecurePass@123",
        "subscribedToNewsLetter": true
      }
    response: |
      HTTP/1.1 201 Created

      {
        "id": 12,
        "firstName": "John",
        "lastName": "Doe",
        "gender": "Male",
        "dateOfBirth": "1990-01-15",
        "email": "john@example.com",
        "phone": "1234567890",
        "status": 1,
        "customerGroupId": 2,
        "channelId": 1,
        "subscribedToNewsLetter": true,
        "isVerified": 1,
        "isSuspended": 0,
        "token": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...",
        "message": null,
        "accessToken": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...",
        "expiresIn": 900,
        "accessTokenExpiresAt": "2026-10-23T10:15:00+00:00",
        "refreshToken": "90|5c48eaa15b597db3...",
        "refreshTokenExpiresAt": "2026-11-22T10:00:00+00:00",
        "name": "John Doe"
      }
    commonErrors:
      - error: 400 Bad Request
        cause: Email already registered on this channel
        solution: Use a different email address
      - error: 422 Validation Error
        cause: Password does not meet requirements
        solution: Use password with 8+ characters, mixed case, numbers, special chars

  - id: register-customer-newsletter
    title: Register with Newsletter Subscription
    description: Create new customer and subscribe to newsletter.
    request: |
      POST /api/shop/customers
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy

      {
        "firstName": "Jane",
        "lastName": "Smith",
        "email": "jane@example.com",
        "password": "SecurePass456!",
        "confirmPassword": "SecurePass456!",
        "phone": "9876543210",
        "gender": "Female",
        "dateOfBirth": "1990-05-20",
        "subscribedToNewsLetter": true
      }
    response: |
      HTTP/1.1 201 Created

      {
        "id": 13,
        "firstName": "Jane",
        "lastName": "Smith",
        "gender": "Female",
        "dateOfBirth": "1990-05-20",
        "email": "jane@example.com",
        "phone": "9876543210",
        "status": 1,
        "customerGroupId": 2,
        "channelId": 1,
        "subscribedToNewsLetter": true,
        "isVerified": 1,
        "isSuspended": 0,
        "token": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...",
        "message": null,
        "accessToken": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...",
        "expiresIn": 900,
        "accessTokenExpiresAt": "2026-10-23T10:15:00+00:00",
        "refreshToken": "91|9ad31f7c04be28a5...",
        "refreshTokenExpiresAt": "2026-11-22T10:00:00+00:00",
        "name": "Jane Smith"
      }
    commonErrors:
      - error: 422 Validation Error
        cause: Customer email already exists on this channel
        solution: Use unique email or reset password instead
---

# Register a New Customer

Create a new customer account with email, password, and optional profile information.

## Endpoint

```
POST /api/shop/customers
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |

## Request Body

```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "Password123!",
  "confirmPassword": "Password123!",
  "phone": "1234567890",
  "gender": "Male",
  "dateOfBirth": "1990-01-15",
  "subscribedToNewsLetter": true
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `firstName` | string | Yes | Customer first name |
| `lastName` | string | Yes | Customer last name |
| `email` | string | Yes | Unique email address |
| `password` | string | Yes | Password (min 8 chars, mixed case, numbers, special) |
| `confirmPassword` | string | Yes | Password confirmation (must match) |
| `phone` | string | No | Phone number |
| `gender` | string | No | One of `Male`, `Female`, `Other` |
| `dateOfBirth` | string | No | Date of birth (YYYY-MM-DD) |
| `subscribedToNewsLetter` | boolean | No | Newsletter subscription (default: false) |
| `deviceToken` | string | No | FCM device token to register push in the same call |

`status`, `isVerified` and `isSuspended` are not request fields and are rejected if sent. The server decides the account's state the way the web storefront sign-up does: `status` is `1` and `isSuspended` is `0`, and `isVerified` follows the store's **email verification** setting under Configuration → Customers → Settings → Email — `1` while it is switched off, `0` while it is switched on and the address has not been confirmed. An account with `isVerified` of `0` cannot sign in until the customer follows the link in the verification email; `POST /api/shop/customer/verification-email` sends that mail again and `POST /api/shop/customer/verify-account` redeems the token it carries.

The account's **channel** and **customer group** are not part of the request body. The server assigns them automatically — the channel from the request's storefront, and the store's default customer group — exactly as the web storefront sign-up does. They come back in the response as `channelId` and `customerGroupId`.

## Response Fields (201 Created)

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Customer ID |
| `firstName` | string | Customer first name |
| `lastName` | string | Customer last name |
| `email` | string | Customer email |
| `phone` | string | Customer phone |
| `gender` | string | Customer gender |
| `dateOfBirth` | string | Customer date of birth |
| `accessToken` | string | **The authentication credential** — send as `Authorization: Bearer <accessToken>` |
| `expiresIn` | integer | Lifetime of the access token in seconds — 900, or 15 minutes, by default |
| `accessTokenExpiresAt` | string | When the access token expires, as an ISO-8601 timestamp |
| `refreshToken` | string | Exchange it at `POST /api/shop/customer/refresh` for a new pair. It works once |
| `refreshTokenExpiresAt` | string | When the refresh token expires, as an ISO-8601 timestamp |
| `token` | string | The same value as `accessToken`, kept for clients of the older flow. It is scheduled for removal, so read `accessToken` in new code |
| `status` | integer | Account status — `1` active, `0` inactive. An inactive account cannot sign in |
| `subscribedToNewsLetter` | boolean | Newsletter subscription status |
| `isVerified` | integer | Email verification state — `1` verified, `0` awaiting confirmation. An unverified account cannot sign in |
| `isSuspended` | integer | Suspension state — `0` not suspended, `1` suspended by an administrator |
| `name` | string | Full customer name |
| `customerGroupId` | integer | Customer group the account is placed in. Assigned automatically by the server (the store's default customer group) — not sent by the client. |
| `channelId` | integer | Channel the account is registered under. Assigned automatically from the request's storefront channel — not sent by the client. |
| `message` | string | `null` on an ordinary sign-up. When email verification is switched on, the token fields are `null` and this field asks the customer to verify the address |

Unlike [login](/api/rest-api/shop/customers/customer-login), the answer carries no `tokenType` and no `session` object.

## Password Requirements

Passwords must contain:
- Minimum 8 characters
- At least one uppercase letter (A-Z)
- At least one lowercase letter (a-z)
- At least one number (0-9)
- At least one special character (!@#$%^&*)

## Related Resources

- [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) — authenticate and receive a customer token
- [Update the Customer Profile](/api/rest-api/shop/customers/update-customer-profile) — patch name, email, phone, and other profile fields
- [Get the Customer Profile](/api/rest-api/shop/customers/get-customer-profile) — read the authenticated customer's account details
