---
outline: false
apiType: rest
examples:
  - id: admin-login
    title: Log In with Email and Password
    description: Exchange an admin's email and password for an access token and a refresh token. The call is public — it carries no Authorization header.
    request: |
      curl -X POST "https://your-domain.com/api/admin/auth/login" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -d '{
          "email": "admin@example.com",
          "password": "admin123",
          "device_name": "iPhone",
          "client_type": "mobile"
        }'
    response: |
      HTTP/1.1 200 OK

      {
        "tokenType": "Bearer",
        "accessToken": "eyJhbGciOiJFUzI1NiIsImtpZCI6Ii4uLiIsInR5cCI6IkpXVCJ9.eyJ...",
        "expiresIn": 900,
        "accessTokenExpiresAt": "2026-10-21T10:15:00+05:30",
        "refreshToken": "77|3f9c0d...",
        "refreshTokenExpiresAt": "2026-11-20T10:00:00+05:30",
        "session": {
          "id": 12,
          "name": "iPhone",
          "clientType": "mobile",
          "expiresAt": "2027-01-19T10:00:00+05:30"
        },
        "admin": {
          "id": 3,
          "name": "Example Admin",
          "email": "admin@example.com",
          "role": {
            "id": 1,
            "name": "Administrator",
            "permissionType": "all"
          }
        },
        "permissions": ["*"],
        "twoFactorRequired": false,
        "challengeToken": null,
        "challengeTokenExpiresAt": null,
        "message": null
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: invalid_credentials — the email or the password is wrong
        solution: Ask for the credentials again. The message is identical whether or not the email belongs to an admin, so do not treat it as an account check.
      - error: 403 Forbidden
        cause: account_inactive — the password was right but the admin account is deactivated
        solution: Have an administrator reactivate the account; no retry will succeed.
      - error: 422 Unprocessable Content
        cause: A missing or malformed email, a missing password, or a client_type outside the five known values
        solution: Correct the body. detail names the first field that failed.
      - error: 429 Too Many Requests
        cause: too_many_login_attempts after five failed attempts for this email and address in a minute, or rate_limit_exceeded for too many requests from the address
        solution: Wait for the Retry-After seconds. The lockout counts failures, so a correct password during it is still refused.
  - id: admin-login-two-factor
    title: Log In with Email and Password — Two-Factor Challenge
    description: The same request for an admin who has two-factor authentication enabled. The password is accepted, but the answer is 202 with a challenge token instead of a token pair.
    request: |
      curl -X POST "https://your-domain.com/api/admin/auth/login" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -d '{
          "email": "admin@example.com",
          "password": "admin123",
          "device_name": "iPhone",
          "client_type": "mobile"
        }'
    response: |
      HTTP/1.1 202 Accepted

      {
        "tokenType": null,
        "accessToken": null,
        "expiresIn": null,
        "accessTokenExpiresAt": null,
        "refreshToken": null,
        "refreshTokenExpiresAt": null,
        "session": null,
        "admin": null,
        "permissions": null,
        "twoFactorRequired": true,
        "challengeToken": "41|9b1e7c...",
        "challengeTokenExpiresAt": "2026-10-21T10:05:00+05:30",
        "message": "Enter the 6-digit code from your authenticator app, or one of your backup codes, to finish logging in."
      }
---

# Log In with Email and Password

Starts a session and returns a short-lived JWT access token and a refresh token. Send the access token as `Authorization: Bearer <accessToken>` on every other Admin API request, and exchange the refresh token at [`POST /api/admin/auth/refresh`](/api/rest-api/admin/auth/refresh) before or after the access token expires.

This is the only way an app obtains an admin access token. API tokens for server integrations are issued in the admin panel or on the console and never through this call.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/auth/login` | POST |

The operation declares no security scheme: it is public, and sending an `Authorization` header changes nothing. No ACL key is checked, because the role that would be consulted is not known until the password has been accepted.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `Accept` | No | `application/json` |

## Request Body

```json
{
  "email": "admin@example.com",
  "password": "admin123",
  "device_name": "iPhone",
  "client_type": "mobile"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `email` | string | Yes | The admin's login email. Validated as an email address. |
| `password` | string | Yes | The admin's password. |
| `device_name` | string | No | Labels the session in the session list — "iPhone", "Warehouse POS". Maximum 100 characters; a longer value answers `422`. |
| `client_type` | string | No | One of `web`, `mobile`, `pos`, `desktop` or `other`. Any other value answers `422`. |

The credentials must travel **in the body**. The processor reads the request payload only, so `?email=` on the query string is not seen and the call answers `422`.

Both `device_name` and `client_type` are optional, and both are worth sending: they are what turns a session list into something an admin can act on, and `client_type` is the only filter [the session list](/api/rest-api/admin/auth/list-sessions) accepts.

## Response Fields

A `200` carries the token pair, the signed-in admin and the role's permissions, flat. `skip_null_values` is off for this resource, so every key below is present on every answer, including the four two-factor keys.

| Field | Type | Description |
|-------|------|-------------|
| `tokenType` | string | Always `Bearer`. |
| `accessToken` | string | The ES256-signed JWT. Send it as `Authorization: Bearer <accessToken>`. |
| `expiresIn` | integer | Lifetime of the access token in seconds — `900` (15 minutes) by default. |
| `accessTokenExpiresAt` | string | When the access token expires, ISO-8601. |
| `refreshToken` | string | The refresh token for this session, in `<id>\|<secret>` form. It works once. |
| `refreshTokenExpiresAt` | string | When the refresh token expires, ISO-8601 — 30 days out by default. |
| `session` | object | The session just started: `id`, `name`, `clientType` and `expiresAt`, the absolute end of the session. |
| `admin` | object | The signed-in admin: `id`, `name`, `email` and a nested `role` of `id`, `name` and `permissionType`. `role` is null for an admin with no role. |
| `permissions` | array | The ACL keys the role grants, or `["*"]` for an all-access role. |
| `twoFactorRequired` | boolean | `false` on a `200`. |
| `challengeToken` | string | `null` on a `200`. |
| `challengeTokenExpiresAt` | string | `null` on a `200`. |
| `message` | string | `null` on a `200`. |

Read `expiresIn` or `accessTokenExpiresAt` from the response rather than hardcoding fifteen minutes — the lifetime is configurable between 5 and 60 minutes, and a token is also capped at the session's own expiry.

`permissions` is for hiding controls the admin cannot use. It is presentation only: the server checks the role on every request whatever the client renders.

## When a Second Factor Is Required

An admin with two-factor authentication enabled and set up gets a **`202 Accepted`** rather than a `200`. The password was correct; the login is not finished.

| Field | On a `202` |
|---|---|
| `twoFactorRequired` | `true` |
| `challengeToken` | The single-use challenge, in `<id>\|<secret>` form |
| `challengeTokenExpiresAt` | When the challenge stops being answerable |
| `message` | What to tell the admin to do next |
| every token field, `session`, `admin`, `permissions` | `null` |

Branch on the **status code**, or on `twoFactorRequired`, before reading `accessToken`. The challenge lives for 5 minutes by default (configurable between 1 and 15) and accepts five wrong codes before it is revoked. Send it with the code to [`POST /api/admin/auth/two-factor`](/api/rest-api/admin/auth/two-factor).

Two-factor authentication is switched on by the admin in the panel, under their own account; there is no API operation that enables it, reads whether it is enabled, or issues backup codes. A client discovers it only by receiving this `202`.

## Login Protection

Failed logins are counted per **email and client address** together, so one admin's wrong password does not lock out another admin behind the same address, and a password-spraying client is slowed per account.

| Setting | Default | Range |
|---|---|---|
| Failed Logins Before Lockout | 5 | 3–20 |
| Login Lockout (seconds) | 60 | 60–3600 |

The lockout seconds are also how long failures are remembered, so the counter clears by itself after a quiet minute. Once the lockout is on, the call answers `429 too_many_login_attempts` with a `Retry-After` header and the credentials are not checked at all — a correct password during the lockout is refused like any other. A successful login clears the counter.

Both values are set under **Configuration → API → Admin Authentication → Login Protection**.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `400` | — | Invalid input. |
| `401` | `invalid_credentials` | Wrong email or password. The message never reveals whether the email exists. |
| `403` | `account_inactive` | The credentials are right but the admin is deactivated. |
| `422` | — | Validation failure: a missing or malformed `email`, a missing `password`, or an unknown `client_type`. `detail` holds the first message. |
| `429` | `too_many_login_attempts` / `rate_limit_exceeded` | The lockout is on for this email and address, or the address is over its per-minute allowance. `Retry-After` carries the seconds to wait. |

```json
{
  "type": "/errors/401",
  "title": "Unauthorized",
  "status": 401,
  "detail": "Please check your credentials and try again.",
  "message": "Please check your credentials and try again.",
  "error": "invalid_credentials"
}
```

Distinguish `401 invalid_credentials` from `403 account_inactive` in the interface: the first is worth a retry with different input, the second is not — no password will work until someone reactivates the account.

## Related Resources

- [Finish a Login with a Two-Factor Code](/api/rest-api/admin/auth/two-factor) — spend the `challengeToken` of a `202`
- [Refresh the Access Token](/api/rest-api/admin/auth/refresh) — renew the pair without asking for the password again
- [Log Out of the Current Session](/api/rest-api/admin/auth/logout) — end the session this call started
- [List My Active Sessions](/api/rest-api/admin/auth/list-sessions) — the sessions each login adds to
- [Email a Password Reset Link](/api/rest-api/admin/auth/forgot-password) — the way out of a forgotten password
- [Admin Authentication](/api/rest-api/admin/auth/) — the tag overview, with every default in one table
- [Authentication](/api/rest-api/admin/authentication) — the full admin token model
