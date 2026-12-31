---
outline: false
apiType: rest
examples:
  - id: admin-two-factor
    title: Finish a Login with a Two-Factor Code
    description: Exchange the challenge token of a 202 login, with the six-digit authenticator code, for the access and refresh token pair.
    request: |
      curl -X POST "https://your-domain.com/api/admin/auth/two-factor" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -d '{
          "challenge_token": "41|9b1e7c...",
          "code": "123456"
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
        "permissions": ["*"]
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: invalid_two_factor_code — the code did not match, or it belongs to a time window already used
        solution: Ask for the code again and retry with the same challenge token. The challenge survives a wrong code, up to five of them.
      - error: 401 Unauthorized
        cause: two_factor_challenge_invalid — the challenge is unknown, already spent, expired or revoked, a fifth wrong code revoked it, or the admin was deactivated or reset their password since the password step
        solution: Start again at POST /api/admin/auth/login; this challenge cannot be recovered.
      - error: 422 Unprocessable Content
        cause: No challenge_token, neither code nor backup_code, both of them together, or a code that is not exactly six digits
        solution: Send challenge_token and exactly one of the two code fields.
      - error: 429 Too Many Requests
        cause: too_many_login_attempts — too many wrong codes for this admin in a minute, five by default
        solution: Wait for the Retry-After seconds. The challenge may already have been revoked, in which case the next answer is 401 two_factor_challenge_invalid.
  - id: admin-two-factor-backup-code
    title: Finish a Login with a Two-Factor Code — Backup Code
    description: The same call with a backup code instead of the authenticator code, for an admin who cannot reach their authenticator app. The accepted backup code is spent.
    request: |
      curl -X POST "https://your-domain.com/api/admin/auth/two-factor" \
        -H "Accept: application/json" \
        -H "Content-Type: application/json" \
        -d '{
          "challenge_token": "41|9b1e7c...",
          "backup_code": "804213"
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
        "permissions": ["*"]
      }
---

# Finish a Login with a Two-Factor Code

Exchanges the `challengeToken` of a `202` login, with the six-digit authenticator `code` or a `backup_code`, for the access and refresh token pair. It is the second half of a login, not an operation a client calls on its own.

Reach this call only after [`POST /api/admin/auth/login`](/api/rest-api/admin/auth/login) has answered `202 twoFactorRequired: true`. The challenge token in that answer is the credential here; the password is not sent again.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/auth/two-factor` | POST |

The operation declares no security scheme. No bearer token is sent — there is none yet — and no ACL key is checked, because the login is not finished.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `Accept` | No | `application/json` |

## Request Body

```json
{
  "challenge_token": "41|9b1e7c...",
  "code": "123456"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `challenge_token` | string | Yes | The `challengeToken` from the `202` login, unchanged. Maximum 255 characters. |
| `code` | string | Conditional | The six-digit code from the authenticator app. Exactly six digits; the spec declares the pattern `^[0-9]{6}$`. |
| `backup_code` | string | Conditional | One of the admin's backup codes, instead of `code`. The spec declares no length; the code accepts up to 50 characters. |

**Send exactly one of `code` and `backup_code`.** Neither answers `422`, and both together answer `422` as well — the validation prohibits the pair rather than preferring one. Keep the keys snake_case, as they are on login.

An accepted authenticator code marks its time window as used, so the same code cannot be replayed even inside the thirty seconds it is still displayed. An accepted backup code is **spent** and removed from the admin's remaining codes.

## Response Fields

A success returns the same token pair a login without a second factor returns, with the four two-factor keys absent — this resource carries no `twoFactorRequired`, `challengeToken`, `challengeTokenExpiresAt` or `message`.

| Field | Type | Description |
|-------|------|-------------|
| `tokenType` | string | Always `Bearer`. |
| `accessToken` | string | The ES256-signed JWT. Send it as `Authorization: Bearer <accessToken>`. |
| `expiresIn` | integer | Lifetime of the access token in seconds — `900` (15 minutes) by default. |
| `accessTokenExpiresAt` | string | When the access token expires, ISO-8601. |
| `refreshToken` | string | The refresh token for the new session, in `<id>\|<secret>` form. It works once. |
| `refreshTokenExpiresAt` | string | When the refresh token expires, ISO-8601 — 30 days out by default. |
| `session` | object | The session this call started: `id`, `name`, `clientType` and `expiresAt`. |
| `admin` | object | The signed-in admin: `id`, `name`, `email` and a nested `role`. |
| `permissions` | array | The ACL keys the role grants, or `["*"]` for an all-access role. |

The session takes its `name` and `clientType` from the **login** request, not from this one — `device_name` and `client_type` are recorded on the challenge at the password step and carried over. Sending them here has no effect.

## How Long the Challenge Lives

| Setting | Default | Range |
|---|---|---|
| Two-Factor Challenge Lifetime (minutes) | 5 | 1–15 |
| Wrong Two-Factor Codes per Minute | 5 | 3–20 |

Both are set under **Configuration → API → Admin Authentication → Login Protection**. The per-minute limit is counted **per admin, across all of their challenges**, and wrong codes are remembered for one minute.

A third limit is not configurable: a single challenge accepts **five** wrong codes and the fifth revokes it, a fixed constant in the package. The difference matters when building the retry interface — the per-minute limit makes the client wait, while the per-challenge limit ends the login attempt for good.

A challenge is answerable only while it is unspent, unrevoked and inside its lifetime. It is also revoked out from under the client when the admin is deactivated or their password is reset between the two steps.

## Handling the Two Refusals

Both failures are `401`, and a client has to tell them apart by the `error` code, not the status.

| `error` | What it means | What to do |
|---|---|---|
| `invalid_two_factor_code` | The code was wrong, or its time window was already used. The challenge is still alive. | Ask for another code and retry with the **same** `challenge_token`. |
| `two_factor_challenge_invalid` | The challenge is unknown, spent, expired or revoked — including by a fifth wrong code. | Send the admin back to the login screen. |

Retrying `two_factor_challenge_invalid` with a new code cannot succeed; the challenge is gone. Treating it as retryable leaves the admin typing codes into a dead prompt.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `400` | — | Invalid input. |
| `401` | `invalid_two_factor_code` | The code did not match. Retry with the same challenge. |
| `401` | `two_factor_challenge_invalid` | The challenge is unknown, used, expired or revoked, including after a fifth wrong code. Log in again. |
| `403` | `account_inactive` | The admin is inactive although the challenge is still valid — reachable only when the status changed without the admin model's events, since an ordinary deactivation revokes the challenge and answers `401`. |
| `422` | — | No `challenge_token`, neither or both of `code` and `backup_code`, or a `code` that is not six digits. `detail` holds the first message. |
| `429` | `too_many_login_attempts` / `rate_limit_exceeded` | Too many wrong codes for this admin in a minute, or the address is over its per-minute allowance. `Retry-After` carries the seconds to wait. |

```json
{
  "type": "/errors/401",
  "title": "Unauthorized",
  "status": 401,
  "detail": "Too many wrong codes. Please log in again.",
  "message": "Too many wrong codes. Please log in again.",
  "error": "two_factor_challenge_invalid"
}
```

That body is the fifth wrong code: the message names the cause, while the `error` code is the same `two_factor_challenge_invalid` a dead challenge carries. Branch on the code and show the message.

## Related Resources

- [Log In with Email and Password](/api/rest-api/admin/auth/login) — the password step that issues the challenge
- [Refresh the Access Token](/api/rest-api/admin/auth/refresh) — renew the pair this call returned
- [Log Out of the Current Session](/api/rest-api/admin/auth/logout) — end the session this call started
- [Admin Authentication](/api/rest-api/admin/auth/) — the tag overview, with every default in one table
- [Authentication](/api/rest-api/admin/authentication) — the full admin token model
