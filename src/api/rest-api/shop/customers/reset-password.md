---
outline: false
examples:
  - id: reset-password
    title: Reset Customer Password Using Token
    description: Redeem the token from the password-reset email and set a new password. Takes the storefront key only — no Authorization header.
    request: |
      curl -X POST "http://localhost/api/shop/customer/reset-password" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -d '{
          "token": "a1b2c3d4e5...",
          "email": "john@example.com",
          "password": "NewPassword123!",
          "password_confirmation": "NewPassword123!"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "message": "Your password has been reset."
      }
    commonErrors:
      - error: '201 Created with "success": false'
        cause: The token is unknown, has expired or has already been redeemed — the message reads "This password reset token is invalid."
        solution: Request a fresh link with POST /api/shop/customer/forgot-password and redeem it within the hour. Read the success flag, not the status code.
      - error: 401 Unauthorized
        cause: missing_key — the X-STOREFRONT-KEY header was not sent
        solution: Send the storefront key on the request.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.
      - error: 422 Unprocessable Content
        cause: The body is not a valid ResetPassword payload
        solution: Post all four fields as JSON — token, email, password and password_confirmation.

  - id: reset-password-rejected-token
    title: A Token That Is No Longer Valid
    description: A token that has expired, been redeemed or never existed still answers 201 — the outcome is in the success flag.
    request: |
      curl -X POST "http://localhost/api/shop/customer/reset-password" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -d '{
          "token": "a1b2c3d4e5...",
          "email": "john@example.com",
          "password": "NewPassword123!",
          "password_confirmation": "NewPassword123!"
        }'
    response: |
      HTTP/1.1 201 Created

      {
        "success": false,
        "message": "This password reset token is invalid."
      }
    commonErrors:
      - error: '"success": false with "We can''t find a user with that email address."'
        cause: No customer with that address exists on the channel the request resolved to
        solution: Send the address the reset was requested for, and the X-Channel header of that channel on a multi-channel store.
      - error: '"success": false with "The password must be at least 6 characters."'
        cause: The new password is shorter than the minimum this endpoint enforces
        solution: Send a longer password; the token is not consumed by a rejected attempt.

---

# Reset Customer Password Using Token

Sets a new password for a customer who cannot sign in, using the token from the password-reset email. It is the second half of the forgotten-password flow: [Request a Password Reset Link](/api/rest-api/shop/customers/forgot-password) mails the token, and this call redeems it. Both calls need the storefront key only — the shopper has no customer token at this point.

A successful reset **ends every API session the customer holds**, so no tokens come back from this call: the shopper logs in again with the new password. A customer who still knows their current password should go through [Change the Customer Password](/api/rest-api/shop/customers/change-password) instead, which needs no email round-trip.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/customer/reset-password` | POST |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Accept` | No | `application/json` |
| `X-Channel` | No | Channel code. The customer is looked up by email **and** channel, so on a multi-channel store send the channel the account belongs to; it defaults to the current channel |

`X-Locale` and `X-Currency` are declared on the operation as well, but nothing in the answer depends on them.

## Request Body

```json
{
  "token": "a1b2c3d4e5...",
  "email": "john@example.com",
  "password": "NewPassword123!",
  "password_confirmation": "NewPassword123!"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `token` | string | Yes | The token from the password-reset email |
| `email` | string | Yes | The address the reset was requested for. Must be a valid email address |
| `password` | string | Yes | The new password. At least 6 characters |
| `password_confirmation` | string | Yes | Must be identical to `password` |

All four keys are snake_case and all four are required — the confirmation included, even though the input object itself allows it to be absent. The confirmation field is `password_confirmation` here, not the `confirmPassword` that [registration](/api/rest-api/shop/customers/customer-registration) and [change password](/api/rest-api/shop/customers/change-password) use.

## Password Rules

This endpoint validates the new password as **at least 6 characters**, matching its confirmation. That is the whole rule it enforces — the stronger policy described on the registration page (8 characters with mixed case, a digit and a special character) is not applied on the reset path. Hold your client to the stricter policy anyway, so a shopper cannot weaken their password by going through a reset.

## Response Fields

`201 Created`, with two fields. Null values are not stripped, so both are present on every answer.

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true` when the password was changed, `false` when the attempt was rejected |
| `message` | string | `Your password has been reset.` on success; the reason on a rejection |

**Read `success`, not the status code.** A wrong token, an unknown address, a mismatched confirmation and a too-short password all answer `201 Created` with `success` set to `false` and the reason in `message`. The statuses the operation declares cover transport and payload problems, not a refused reset.

The messages are the framework's own password-broker lines, so they distinguish the two common failures:

| `message` | What happened |
|-----------|---------------|
| `This password reset token is invalid.` | The token is unknown, expired, or already redeemed |
| `We can't find a user with that email address.` | No customer with that address on the channel the request resolved to |

Unlike [forgot password](/api/rest-api/shop/customers/forgot-password), which answers identically whatever the address, this endpoint's message does tell a caller whether an address is registered. Do not pass it to the shopper verbatim on a public reset screen; show one neutral "that link is no longer valid" instead.

No token pair is returned. Send the shopper to [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) with the new password.

## The Emailed Token

The token comes from `POST /api/shop/customer/forgot-password` and from nowhere else; the same value is what the storefront's own `/reset-password/{token}` page redeems, so a headless client and the web page are interchangeable.

| Property | Value |
|----------|-------|
| Lifetime | **60 minutes** from the moment the reset was requested |
| Reuse | **Single-use** — it is deleted the moment a reset succeeds |
| Replacement | Requesting another link for the same address issues a new token and retires the old one |
| Request throttle | A second request for the same address inside 60 seconds is throttled and sends no mail |

A rejected attempt does **not** consume the token, so a shopper who mistypes the confirmation can submit the same token again inside the hour.

## Sessions After a Reset

A successful reset revokes **every** API session the customer holds — the one that asked for the reset included — and clears their storefront web sessions. That is deliberate: a reset is the recovery path for an account that may have been taken over, so nothing that was signed in before the reset stays signed in.

What a client sees afterwards:

- A stored access token answers `401` with `error` of `unauthenticated`.
- A stored refresh token answers `401` with `error` of `refresh_token_invalid` at [Refresh the Access Token](/api/rest-api/shop/customers/refresh-token).
- Sessions appear as revoked, with a reason recording the password reset, in [the customer's session list](/api/rest-api/shop/customers/list-customer-sessions).

Clear both stored tokens as soon as `success` comes back `true`, rather than waiting for the first `401`.

This is **not** governed by the `revoke_sessions_on_password_change` setting (default `true`), which applies to a password *change* by a signed-in customer and spares that customer's current session. The reset path revokes unconditionally, so switching that setting off does not keep a reset shopper signed in.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `400` | — | Invalid input. |
| `401` | `missing_key` | The `X-STOREFRONT-KEY` header is missing. |
| `403` | `invalid_key` | The storefront key is invalid or inactive, or not allowed from this IP address. |
| `422` | — | Validation Error — the body is not a valid payload for this resource. |

```json
{
  "message": "X-STOREFRONT-KEY header is required",
  "error": "missing_key",
  "header_name": "X-STOREFRONT-KEY",
  "key_type": "shop"
}
```

A refused reset is not among them — see **Response Fields** above.

## Related Resources

- [Request a Password Reset Link](/api/rest-api/shop/customers/forgot-password) — the call that mails the token this one redeems
- [Change the Customer Password](/api/rest-api/shop/customers/change-password) — for a customer who knows their current password
- [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) — sign in again after the reset
- [Refresh the Access Token](/api/rest-api/shop/customers/refresh-token) — the call that starts answering `refresh_token_invalid` once a reset has revoked the session
- [Log Out of Every Session](/api/rest-api/shop/customers/logout-all-sessions) — the same effect, on request, for a signed-in customer
