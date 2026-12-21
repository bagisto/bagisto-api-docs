---
outline: false
examples:
  - id: customer-logout
    title: Log Out of the Current Session
    description: End the customer's authenticated session.
    request: |
      POST /api/shop/customer/logout
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    response: |
      HTTP/1.1 201 Created

      {
        "success": true,
        "message": "Logged out successfully"
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: Customer not authenticated
        solution: Only authenticated customers can logout
      - error: 400 Bad Request
        cause: Invalid logout request
        solution: Ensure Bearer token is provided

---

# Log Out of the Current Session

End the customer's authenticated session and revoke the bearer token it was started with.

## Endpoint

```
POST /api/shop/customer/logout
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | Bearer token (customer login required) |

## Request Body

```json
{}
```

No body parameters required.

## Response Fields (201 Created)

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true` when the session was ended |
| `message` | string | Success message |

## After Logout

Only the session the request was made on is ended. Other sessions the same customer holds — a second device, another browser — keep working, so logging out on a phone does not sign the shopper out on their laptop. `POST /api/shop/customer/logout-all` is the call that ends every one of them.

- The access token used here answers `401` on every later request, and the refresh token issued with it can no longer be exchanged.
- The customer's cart, wishlist, and compare list are untouched and are still there at the next login.
- Any device token registered for push notifications is cleared as part of the call.

## Use Cases

- **Sign out on one device** — call with that device's token and discard it locally; other sessions stay live.
- **Sign out everywhere** — call `POST /api/shop/customer/logout-all` once; it ends every session without the client having to hold a token for each.
- **Manage devices from the account screen** — list the sessions with `GET /api/shop/customer/sessions` and end a single one with `DELETE /api/shop/customer/sessions/{id}`, which is the per-device counterpart of this call.

## Best Practices

- **Discard the token pair client-side even if the call fails** — a session the server already ended answers `401` here too, and the shopper still expects to be signed out.
- **Do not use logout to clear a cart** — the cart survives; remove the items explicitly if the flow needs an empty cart.
- **Reach for `logout-all` after a password change or a suspected compromise** — one call ends every session rather than leaving the other devices signed in.

## Related Resources

- [Log In with Email and Password](/api/rest-api/shop/customers/customer-login) — authenticate and receive a customer token
- [Register a New Customer](/api/rest-api/shop/customers/customer-registration) — create an account and receive a token
- [Verify Customer Bearer Token](/api/rest-api/shop/customers/customer-verify-token) — check whether a stored token still resolves
