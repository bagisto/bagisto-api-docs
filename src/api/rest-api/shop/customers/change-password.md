---
outline: false
examples:
  - id: change-password
    title: Change the Customer Password
    description: A logged-in customer changes their password by supplying the current password plus a new password and its confirmation.
    request: |
      PUT /api/shop/customer/profile
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxx
      Authorization: Bearer 3628|zGSvw5t...

      {
        "currentPassword": "OldPass123!",
        "password": "NewPass456!",
        "confirmPassword": "NewPass456!"
      }
    response: |
      HTTP/1.1 200 OK

      {
        "id": "1192",
        "_id": "1192",
        "firstName": "Pw",
        "lastName": "Tester",
        "email": "pw.change@example.com",
        "phone": "12125550111",
        "status": "1",
        "subscribedToNewsLetter": false,
        "isVerified": "false",
        "isSuspended": "false",
        "success": true,
        "message": "Customer profile updated successfully"
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: Missing or invalid customer token
        solution: Log the customer in and send their Bearer token.
      - error: 400 Bad Request
        cause: currentPassword is missing or does not match the account's current password — the message reads "The current password you entered is incorrect"
        solution: Send the customer's correct current password.
      - error: 400 Bad Request — Password and confirm password do not match
        cause: password and confirmPassword carry different values
        solution: Make the new password and its confirmation identical.

---

# Change the Customer Password

A **logged-in** customer changes their own password by sending their **current** password together with a new password and its confirmation. This is part of the customer profile-update endpoint.

This endpoint is for a customer who knows their current password. A **forgotten** password goes through [Request a Password Reset Link](/api/rest-api/shop/customers/forgot-password) instead, which emails a reset link; the token in that link is redeemed either on the storefront web page or through `POST /api/shop/customer/reset-password`.

## Endpoint

```
PUT /api/shop/customer/profile
```

The call takes no path parameter — the account acted on is the one the Bearer token belongs to.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <token>` — the customer's token from [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) |

## Request Body

```json
{
  "currentPassword": "OldPass123!",
  "password": "NewPass456!",
  "confirmPassword": "NewPass456!"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `currentPassword` | string | Yes | The customer's existing password (verified before the change) |
| `password` | string | Yes | The new password |
| `confirmPassword` | string | Yes | Must match `password` |

This is the same endpoint used to update profile fields (name, email, …) — to change the password, send the three password fields above. Sending profile fields without the password fields updates the profile without touching the password.

## Response (200 OK)

The endpoint returns the updated customer profile.

| Field | Type | Description |
|-------|------|-------------|
| `id` / `_id` | string | Customer ID |
| `firstName` / `lastName` / `email` | string | Profile fields |
| `success` | boolean | Whether the update succeeded |
| `message` | string | Human-readable result |

After the change, the old password stops working and the customer logs in with the new one. The current session is not ended by the change; the access token stays usable until it expires and the refresh token keeps the session alive. Call `POST /api/shop/customer/logout-all` after a password change if the flow should sign the shopper out of every other device.

## Related Resources

- [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) — authenticate and receive a customer token
- [Update the Customer Profile](/api/rest-api/shop/customers/update-customer-profile) — patch name, email, phone, and other profile fields
- [Request a Password Reset Link](/api/rest-api/shop/customers/forgot-password) — email a reset link to the shopper
