---
outline: false
examples:
  - id: forgot-password
    title: Request a Password Reset Link
    description: Request a password reset email.
    request: |
      POST /api/shop/customer/forgot-password
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy

      {
        "email": "john@example.com"
      }
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "message": "Reset link sent successfully to your email"
      }
    commonErrors:
      - error: 422 Unprocessable Entity
        cause: The email field is missing
        solution: Send an email address in the body
      - error: 400 Bad Request
        cause: Invalid email format
        solution: Provide valid email address
      - error: 401 Unauthorized
        cause: The X-STOREFRONT-KEY header is missing
        solution: Send the storefront key on the request

---

# Request a Password Reset Link

Sends a password reset email when the address belongs to a customer of the current channel. The answer is the same whether or not it does, so the endpoint cannot be used to discover registered addresses.

## Endpoint

```
POST /api/shop/customer/forgot-password
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |

This endpoint is public — it takes the storefront key but no customer token, since the shopper cannot sign in at this point.

## Request Body

```json
{
  "email": "john@example.com"
}
```

## Request Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `email` | string | Yes | Email address associated with account |

## Response Fields (201 Created)

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true` when the request was accepted. |
| `message` | string | `Reset link sent successfully to your email`. |

An address that belongs to no customer of this channel gets the same `201` and the same body — the endpoint deliberately does not reveal whether it is registered.

## The Reset Link

The mail carries a storefront URL of the form:

```
https://yourstore.com/reset-password/{token}
```

Opening it renders the store's reset form; submitting that form sets the new password. A headless client can instead redeem the same token itself by posting `token`, `email`, `password` and `password_confirmation` to `POST /api/shop/customer/reset-password`. The token is single-use, is invalidated once the reset completes, and is superseded when a newer reset request is made for the same address.

## Use Cases

- **Reset link from a login screen** — post the email the shopper typed and show one neutral confirmation; the shopper completes the reset from the mail, either on the storefront page or in-app.
- **In-app reset in a native client** — deep-link the emailed token into the app and finish the flow with `POST /api/shop/customer/reset-password`, so the shopper never leaves it.

## Behaviour

1. The endpoint is public — it takes the storefront key and no customer token.
2. A reset link is mailed to the address when it belongs to a registered customer of the current channel. The link is valid for **60 minutes**.
3. Repeating the request for the same address inside **60 seconds** is throttled and no second mail goes out.
4. A registered address, an unregistered one and a throttled repeat all answer the same way, so nothing in the response tells a caller which case it hit.
5. The emailed token is redeemed either on the storefront reset page or through `POST /api/shop/customer/reset-password`, which takes `token`, `email`, `password` and `password_confirmation`.

## Best Practices

- **Show one neutral confirmation whatever the response says** — the answer is identical in every case, and inventing a "not found" message tells an attacker which addresses are registered.
- **Back off for a minute before retrying** — a resend inside the throttle window answers the same way without sending a second mail.
- **Carry the token into the app rather than the browser** — a native client can deep-link the emailed token and finish on `POST /api/shop/customer/reset-password`.
- **Go through [Change the Customer Password](/api/rest-api/shop/customers/change-password) when the customer is logged in** — that path takes the current password and needs no email round-trip.

## Related Resources

- [Change the Customer Password](/api/rest-api/shop/customers/change-password) — rotate the password of a logged-in customer
- [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) — authenticate and receive a customer token
- [Register a New Customer](/api/rest-api/shop/customers/customer-registration) — create an account and receive a token
