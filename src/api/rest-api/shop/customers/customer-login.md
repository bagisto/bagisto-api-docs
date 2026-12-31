---
outline: false
examples:
  - id: customer-login
    title: Log In with Email and Password
    description: Authenticate a customer with email and password to get an access token and a refresh token.
    request: |
      POST /api/shop/customer/login
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxx

      {
        "email": "john@example.com",
        "password": "Password123!",
        "device_name": "iPhone 15",
        "client_type": "mobile"
      }
    response: |
      HTTP/1.1 201 Created

      {
        "tokenType": "Bearer",
        "accessToken": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6Ii4uLiJ9.eyJ0eXAiOiJjdXN0b21lcl9hY2Nlc3MiLCJzdWIiOjExOTF9.c2lnbmF0dXJl",
        "expiresIn": 900,
        "accessTokenExpiresAt": "2026-10-23T10:15:00+00:00",
        "refreshToken": "88|7c1f4e2a9b...",
        "refreshTokenExpiresAt": "2026-11-22T10:00:00+00:00",
        "session": {
          "id": 41,
          "name": "iPhone 15",
          "clientType": "mobile",
          "expiresAt": "2027-01-21T10:00:00+00:00"
        },
        "customer": {
          "id": 1191,
          "firstName": "John",
          "lastName": "Doe",
          "email": "john@example.com"
        },
        "id": 1191,
        "_id": 1191,
        "token": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6Ii4uLiJ9.eyJ0eXAiOiJjdXN0b21lcl9hY2Nlc3MiLCJzdWIiOjExOTF9.c2lnbmF0dXJl",
        "cartId": null,
        "success": true,
        "message": "You have logged in successfully"
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: Wrong email or password — invalid_credentials, the same answer whether or not the email exists on this channel
        solution: Verify credentials and try again
      - error: 400 Bad Request
        cause: Missing email or password
        solution: Provide both email and password
      - error: 403 Forbidden
        cause: The account is not activated (account_inactive) or its email is not verified yet (account_unverified)
        solution: Activate the account, or resend the verification email with POST /api/shop/customer/verification-email
      - error: 429 Too Many Requests
        cause: Too many failed logins for this email and address — five in 60 seconds by default (too_many_login_attempts)
        solution: Wait for the Retry-After seconds before trying again

  - id: customer-login-merge-guest-cart
    title: Log In and Merge a Guest Cart
    description: Sign in and fold the guest's cart into the customer's cart in the same call.
    request: |
      POST /api/shop/customer/login
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxx

      {
        "email": "john@example.com",
        "password": "Password123!",
        "guest_cart_token": "2f1c6f7e-5a0b-4c1e-9d0a-1b2c3d4e5f60"
      }
    response: |
      HTTP/1.1 201 Created

      {
        "tokenType": "Bearer",
        "accessToken": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6Ii4uLiJ9.eyJ0eXAiOiJjdXN0b21lcl9hY2Nlc3MiLCJzdWIiOjExOTF9.c2lnbmF0dXJl",
        "expiresIn": 900,
        "accessTokenExpiresAt": "2026-10-23T10:15:00+00:00",
        "refreshToken": "89|3a7b2c9d1e...",
        "refreshTokenExpiresAt": "2026-11-22T10:00:00+00:00",
        "id": 1191,
        "_id": 1191,
        "cartId": 884,
        "success": true,
        "message": "You have logged in successfully"
      }
    commonErrors:
      - error: cartId is null
        cause: The guest_cart_token no longer names a guest cart
        solution: This is not an error — the token is ignored and the customer keeps their own cart

---

# Log In with Email and Password

Signs a customer in on the current channel with email and password, as the storefront does, and starts a session. An inactive or unverified customer is refused.

## Endpoint

```
POST /api/shop/customer/login
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |

## Request Body

```json
{
  "email": "john@example.com",
  "password": "Password123!",
  "device_name": "iPhone 15",
  "client_type": "mobile"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `email` | string | Yes | Customer email address |
| `password` | string | Yes | Customer password |
| `device_name` | string | No | Label for the session in the session list, such as `iPhone 15` |
| `client_type` | string | No | One of `web`, `mobile`, `pos`, `desktop`, `other`. Labels the session alongside `device_name` |
| `guest_cart_token` | string | No | The token of a guest cart to merge into the customer's cart in the same step. The merged cart comes back in `cartId`; a token that no longer names a guest cart is ignored |

## Response Fields (201 Created)

The response is flat — the tokens are at the top level.

| Field | Type | Description |
|-------|------|-------------|
| `tokenType` | string | Always `Bearer` |
| `accessToken` | string | **The authentication credential.** Send as `Authorization: Bearer <accessToken>` on every customer-scoped request |
| `expiresIn` | integer | Lifetime of the access token in seconds — 900, or 15 minutes, by default |
| `accessTokenExpiresAt` | string | When the access token expires, as an ISO-8601 timestamp |
| `refreshToken` | string | Exchange it at `POST /api/shop/customer/refresh` for a new pair. It works once |
| `refreshTokenExpiresAt` | string | When the refresh token expires, as an ISO-8601 timestamp |
| `session` | object | The session this login started — `id`, `name`, `clientType` and `expiresAt`. `DELETE /api/shop/customer/sessions/{id}` ends it |
| `customer` | object | The signed-in customer — `id`, `firstName`, `lastName` and `email` |
| `id` / `_id` | integer | Customer ID |
| `token` | string | The same value as `accessToken`, kept for clients of the older flow. It is scheduled for removal, so read `accessToken` in new code |
| `cartId` | integer | The cart a `guest_cart_token` was merged into, `null` when no cart was merged |
| `success` | boolean | Whether login succeeded |
| `message` | string | Human-readable result |

## Token Usage

Send the returned `accessToken` on customer-scoped requests:

```bash
Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6Ii4uLiJ9...
```

## Session Management

- The access token lasts **15 minutes**. When a request answers `401` with `access_token_expired`, post the refresh token to `POST /api/shop/customer/refresh`, store the new pair and retry.
- A refresh token works **once**. Presenting one that has already been exchanged ends the whole session, so never retry a refresh with the old value.
- Use [Verify Customer Bearer Token](/api/rest-api/shop/customers/customer-verify-token) to check validity when resuming a session.
- [Log Out of the Current Session](/api/rest-api/shop/customers/customer-logout) ends this session; `POST /api/shop/customer/logout-all` ends every session the customer holds.
- `GET /api/shop/customer/sessions` lists the active sessions and `DELETE /api/shop/customer/sessions/{id}` ends a single one — this is what `device_name` and `client_type` label.

## Merging a Guest Cart

A shopper who filled a cart as a guest holds a `cartToken` from `POST /api/shop/cart`. Send it as `guest_cart_token` here to fold that cart into the customer's cart during login, or call `POST /api/shop/cart/merge` afterwards with the customer token. Either way the surviving cart comes back in `cartId`.

## Related Resources

- [Register a New Customer](/api/rest-api/shop/customers/customer-registration) — create an account and receive a token pair
- [Log In with a Social Account](/api/rest-api/shop/customers/social-login) — sign in with a Google, Facebook or LinkedIn token instead
- [Verify Customer Bearer Token](/api/rest-api/shop/customers/customer-verify-token) — check whether a stored token still resolves
- [Log Out of the Current Session](/api/rest-api/shop/customers/customer-logout) — revoke the token used on the request
- [Get the Customer Profile](/api/rest-api/shop/customers/get-customer-profile) — read the authenticated customer's account details
