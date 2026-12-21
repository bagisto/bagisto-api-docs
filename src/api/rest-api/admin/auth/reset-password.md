---
outline: false
apiType: rest
examples:
  - id: admin-reset-password
    title: Reset a Password with the Emailed Token
    description: Set a new password with the token from the reset email. On success every API session of the admin is revoked, so the next step is a fresh login.
    request: |
      curl -X POST "https://your-domain.com/api/admin/auth/reset-password" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -d '{
          "token": "6f1c0e...",
          "email": "admin@example.com",
          "password": "new-secret",
          "password_confirmation": "new-secret"
        }'
    response: |
      HTTP/1.1 200 OK

      {
        "success": true,
        "message": "Your password has been reset. Please log in again."
      }
    commonErrors:
      - error: 422 Unprocessable Content
        cause: password_reset_token_invalid — the token and email do not match a live reset request, because the token was already spent, has expired, or belongs to another address
        solution: Request a new link with POST /api/admin/auth/forgot-password and use the token from the newest email.
      - error: 422 Unprocessable Content
        cause: A validation failure — a missing field, a password under six characters, or a password_confirmation that does not match
        solution: Correct the body. This case carries no error field, only the problem document, so branch on the presence of error rather than on the status.
      - error: 429 Too Many Requests
        cause: too_many_password_requests — more than five reset-password requests from this client address in a minute, or rate_limit_exceeded for too many requests overall
        solution: Wait for the Retry-After seconds, then retry with the same token; a refused request does not spend it.
---

# Reset a Password with the Emailed Token

Sets a new password with the token from the reset email, through core's admin password broker. Every API session of the admin is revoked, and every API token too when *Revoke API Tokens on Password Change* is on; log in again afterwards.

It is the second half of the flow [`POST /api/admin/auth/forgot-password`](/api/rest-api/admin/auth/forgot-password) starts. The token is the credential, so the call is public and the admin never proves anything else — which is why a successful reset ends everything that was signed in before it.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/auth/reset-password` | POST |

The operation declares no security scheme and checks no ACL key. An admin resetting a forgotten password has no token to send.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `Accept` | No | `application/json` |

## Request Body

```json
{
  "token": "6f1c0e...",
  "email": "admin@example.com",
  "password": "new-secret",
  "password_confirmation": "new-secret"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `token` | string | Yes | The token from the reset email, unchanged. The spec declares no length; the code accepts up to 255 characters. |
| `email` | string | Yes | The same address the link was requested for. The token is only valid together with it. |
| `password` | string | Yes | The new password. Minimum 6 characters. |
| `password_confirmation` | string | Yes | The new password again. It must match `password` exactly. |

All four are required. `token` and `email` are checked as a pair by the password broker, so a token lifted from another admin's email answers `422` rather than resetting anything.

The token's own lifetime belongs to Laravel's password broker configuration, not to the API package's settings, so it is not one of the values under *Configuration → API → Admin Authentication*.

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true`. A failure is an HTTP error, not `success: false`. |
| `message` | string | The translated confirmation, "Your password has been reset. Please log in again." by default. |

## What a Successful Reset Revokes

| Credential | After the reset |
|---|---|
| Every API session of the admin | **Always revoked**, whatever the configuration, with the reason `password_reset`. Their access and refresh tokens stop working. |
| The admin's API tokens | Revoked when *Revoke API Tokens on Password Change* is on. It is **off** by default. |
| The admin's admin-panel web sessions | Dropped as well, so the browser is signed out too. |

The session revocation is unconditional here and does not follow *Revoke Sessions on Password Change* — that setting governs a password change made by a signed-in admin through `PUT /api/admin/account`, where the session making the change is kept. A reset keeps nothing, because the person resetting the password is, as far as the server knows, not any of the devices currently signed in.

So the step after a `200` is always a fresh [login](/api/rest-api/admin/auth/login). A client holding tokens from before the reset should clear them rather than try them; they will answer `401`.

Both the request and the reset are recorded under *Settings → API Audit*, a failed reset included, along with the broker's own status.

## Rate Limit

| Setting | Default | Range |
|---|---|---|
| Password Requests per Minute | 5 | 1–20 |

Counted **per client address**, with reset-password counted separately from forgot-password against the same figure. Over the limit the call answers `429 too_many_password_requests` with a `Retry-After` header. The limit is checked before the token is examined, so a refused request does not spend the token — the same one still works once the wait is over.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `400` | — | Invalid input. |
| `422` | — | Validation failure: a missing field, a `password` under six characters, or a `password_confirmation` that does not match. A plain problem document; `detail` holds the first message. |
| `422` | `password_reset_token_invalid` | The token and email do not match a live reset request. |
| `429` | `too_many_password_requests` / `rate_limit_exceeded` | Too many password requests from this address in a minute, or the address is over its general per-minute allowance. `Retry-After` carries the seconds to wait. |

Two different bodies share the `422`. A validation failure is the problem document alone:

```json
{
  "type": "/errors/422",
  "title": "Bad Request",
  "status": 422,
  "detail": "The password field confirmation does not match."
}
```

A dead token adds the coded pair beside it:

```json
{
  "type": "/errors/422",
  "title": "Unprocessable Content",
  "status": 422,
  "detail": "This password reset token is invalid or has expired.",
  "message": "This password reset token is invalid or has expired.",
  "error": "password_reset_token_invalid"
}
```

Branch on whether `error` is present, not on the status. The two want opposite handling: a validation failure is worth re-showing the form for, while `password_reset_token_invalid` means the link is spent or stale and the admin has to request a new one.

There is **no `401`** on this operation, and no separate status for an unknown email — a wrong address simply fails to match a live reset request, like a wrong token.

## Related Resources

- [Email a Password Reset Link](/api/rest-api/admin/auth/forgot-password) — request the token this call spends
- [Log In with Email and Password](/api/rest-api/admin/auth/login) — the required next step after a reset
- [List My Active Sessions](/api/rest-api/admin/auth/list-sessions) — empty for this admin until the next login
- [Admin Authentication](/api/rest-api/admin/auth/) — the tag overview, with every default in one table
- [Authentication](/api/rest-api/admin/authentication) — the full admin token model, including `PUT /api/admin/account`
