---
outline: false
apiType: rest
examples:
  - id: admin-forgot-password
    title: Email a Password Reset Link
    description: Send the admin password reset email for an address. The answer is the same whether or not the address belongs to an admin.
    request: |
      curl -X POST "https://your-domain.com/api/admin/auth/forgot-password" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -d '{
          "email": "admin@example.com"
        }'
    response: |
      HTTP/1.1 200 OK

      {
        "success": true,
        "message": "Reset Password link sent"
      }
    commonErrors:
      - error: 422 Unprocessable Content
        cause: A missing or malformed email
        solution: Send a well-formed email address under the key email. detail holds the first message.
      - error: 429 Too Many Requests
        cause: too_many_password_requests — more than five forgot-password requests from this client address in a minute, or rate_limit_exceeded for too many requests overall
        solution: Wait for the Retry-After seconds. The limit is per address, so a shared office address can reach it with several admins behind it.
---

# Email a Password Reset Link

Sends core's admin password reset email when the address belongs to an admin. The answer is the same whether or not it does.

This is the first half of the forgotten-password flow: it only puts a token in the admin's inbox. The password itself is set by [`POST /api/admin/auth/reset-password`](/api/rest-api/admin/auth/reset-password) with the token from that email.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/auth/forgot-password` | POST |

The operation declares no security scheme: it is public, as it must be — the caller is an admin who cannot sign in. No ACL key is checked.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `Accept` | No | `application/json` |

## Request Body

```json
{
  "email": "admin@example.com"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `email` | string | Yes | The admin's login email. Validated as an email address; the spec declares no length, and the code accepts up to 255 characters. |

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true`. It reports that the request was accepted, not that an email was sent. |
| `message` | string | The translated confirmation, "Reset Password link sent" by default. |

## The Answer Does Not Reveal the Address

A `200` means the same thing for an address that belongs to an admin and one that does not: the request was accepted. Nothing in the status, the body or the timing distinguishes them, and a failure to deliver the mail is reported to the application log rather than to the caller.

Mirror that in the interface. A message along the lines of "If that address belongs to an admin account, a reset link is on its way" is accurate for both cases; "We have emailed you a link" promises an email that may not exist. What the API deliberately will not do is let a caller use this endpoint to learn which addresses are admin accounts, and a client that reports "no such account" hands that back.

## Rate Limit

| Setting | Default | Range |
|---|---|---|
| Password Requests per Minute | 5 | 1–20 |

Counted **per client address**, with forgot-password and reset-password counted separately against the same allowance figure — five of each a minute by default, not five between them. Over the limit the call answers `429 too_many_password_requests` with a `Retry-After` header. The setting lives under **Configuration → API → Admin Authentication → Login Protection**.

The limit is per address rather than per email, so several admins behind one office address share it. That is the usual cause of an unexpected `429` on an otherwise quiet store.

Every request is recorded under *Settings → API Audit*, including the address asked for and whether a reset link was actually sent — which is where an administrator can see what a `200` did not say.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `400` | — | Invalid input. |
| `422` | — | Validation failure: a missing or malformed `email`. `detail` holds the first message. |
| `429` | `too_many_password_requests` / `rate_limit_exceeded` | Too many password requests from this address in a minute, or the address is over its general per-minute allowance. `Retry-After` carries the seconds to wait. |

```json
{
  "type": "/errors/429",
  "title": "Too Many Requests",
  "status": 429,
  "detail": "Too many password requests. Please try again in 42 seconds.",
  "message": "Too many password requests. Please try again in 42 seconds.",
  "error": "too_many_password_requests"
}
```

There is **no `401` and no `404`** on this operation. An unknown address is not an error, which is the whole point: the only failures are a malformed request and too many of them.

## Related Resources

- [Reset a Password with the Emailed Token](/api/rest-api/admin/auth/reset-password) — spend the token this email carries
- [Log In with Email and Password](/api/rest-api/admin/auth/login) — sign in once the password is set
- [Admin Authentication](/api/rest-api/admin/auth/) — the tag overview, with every default in one table
- [Authentication](/api/rest-api/admin/authentication) — the full admin token model
