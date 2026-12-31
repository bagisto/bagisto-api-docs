---
outline: false
apiType: rest
---

# Admin Authentication

The nine operations in this tag — from `/api/admin/auth/login` to `/api/admin/auth/sessions` — are how an app signs an admin in, keeps that login alive, ends it, and lets the admin see and revoke their own sessions. Everything else in the Admin API expects the credential these operations hand out: `Authorization: Bearer <accessToken>`.

They sit **before** the permission system. A role's ACL keys decide what a signed-in admin may do; they cannot decide whether an admin may try to sign in, so no ACL key applies to login, two-factor, refresh, logout, the password operations or the caller's own session list. Once an access token exists, every other operation is checked against the role of the admin it belongs to — that part is covered in the [Authentication guide](/api/rest-api/admin/authentication).

## The Operations

| Operation | Path | Method | Credential |
|---|---|---|---|
| [Log In with Email and Password](/api/rest-api/admin/auth/login) | `/api/admin/auth/login` | POST | none |
| [Finish a Login with a Two-Factor Code](/api/rest-api/admin/auth/two-factor) | `/api/admin/auth/two-factor` | POST | the challenge token |
| [Refresh the Access Token](/api/rest-api/admin/auth/refresh) | `/api/admin/auth/refresh` | POST | the refresh token |
| [Log Out of the Current Session](/api/rest-api/admin/auth/logout) | `/api/admin/auth/logout` | POST | session access token |
| [Log Out of Every Session](/api/rest-api/admin/auth/logout-all) | `/api/admin/auth/logout-all` | POST | session access token |
| [Email a Password Reset Link](/api/rest-api/admin/auth/forgot-password) | `/api/admin/auth/forgot-password` | POST | none |
| [Reset a Password with the Emailed Token](/api/rest-api/admin/auth/reset-password) | `/api/admin/auth/reset-password` | POST | the emailed token |
| [List My Active Sessions](/api/rest-api/admin/auth/list-sessions) | `/api/admin/auth/sessions` | GET | session access token |
| [Revoke One of My Sessions](/api/rest-api/admin/auth/revoke-session) | `/api/admin/auth/sessions/12` | DELETE | session access token |

The four session operations — logout, logout-all, the session list and the single revoke — belong to a person who is signed in. Called with an **API token** they answer `403 access_token_required`; an API token has no session to end or list.

## The Sequence

1. **Log in.** `POST /api/admin/auth/login` with `email` and `password`. A `200` carries `accessToken`, `refreshToken`, the `session`, the `admin` and the role's `permissions`.
2. **Finish a second factor, when there is one.** A login by an admin with two-factor authentication enabled answers `202` instead, with `twoFactorRequired: true` and a `challengeToken` and no tokens. Send that token with the code to `POST /api/admin/auth/two-factor` to get the pair.
3. **Send the access token** as `Authorization: Bearer <accessToken>` on every other Admin API request.
4. **Refresh before or after it expires.** `POST /api/admin/auth/refresh` returns a new pair in the same session and retires the refresh token sent. Run one refresh at a time.
5. **Log out.** `POST /api/admin/auth/logout` ends this session; `POST /api/admin/auth/logout-all` ends all of them. A session also ends on its own at the absolute lifetime below, whatever the refreshing.

A forgotten password sits outside the sequence: `POST /api/admin/auth/forgot-password` emails a link and `POST /api/admin/auth/reset-password` spends its token. A successful reset revokes every API session of that admin, so the next step is a fresh login.

## Lifetimes and Limits

These are the shipped defaults, from the package's `admin-auth.php`. Each is overridden in the admin panel under **Configuration → API → Admin Authentication**, within the range shown; a changed lifetime applies to tokens issued afterwards.

| Setting | Default | Range | What it governs |
|---|---|---|---|
| Access Token Lifetime (minutes) | 15 | 5–60 | How long `accessToken` authenticates a request. |
| Refresh Token Lifetime (days) | 30 | 1–90 | How long a refresh token can still be exchanged. |
| Absolute Session Lifetime (days) | 90 | 1–365 | The ceiling on a session, however often it is refreshed. |
| Requests per Minute per Signed-in Admin | 60 | 1–100000 | Requests counted against a session access token. |
| Requests per Minute per API Token | 60 | 1–100000 | Requests counted against an API token. |
| Requests per Minute without a Token, per IP Address | 60 | 10–1000 | Covers login, two-factor, refresh and the password operations. |
| Failed Logins Before Lockout | 5 | 3–20 | Failed logins per email and client address before the lockout. |
| Login Lockout (seconds) | 60 | 60–3600 | How long that lockout lasts, and how long failures are remembered. |
| Two-Factor Challenge Lifetime (minutes) | 5 | 1–15 | How long a `challengeToken` stays answerable. |
| Wrong Two-Factor Codes per Minute | 5 | 3–20 | Wrong codes per admin, across all of their challenges. |
| Password Requests per Minute | 5 | 1–20 | Forgot and reset requests per client address, counted separately. |

Two limits a client might expect are **not** among them. There is no cap on how many sessions one admin may hold at once — a login always starts a new session, and the list is pruned only by revocation and expiry. And refreshing has no limit of its own beyond the per-address allowance above, so the admin `429` on a refresh is always `rate_limit_exceeded`; the storefront's per-session refresh limit has no admin counterpart.

A refresh token never outlives its session: when the refresh lifetime would run past the absolute session lifetime, the token expires with the session instead.

## Auditing

Every one of these operations is recorded under **Settings → API Audit** — successful logins, failed logins, lockouts, two-factor challenges and wrong codes, refreshes, a reused refresh token, logout, logout-all, a revoked session, and both password operations. The audit row carries the admin, the session, the client address and the user agent, so a client does not need to log authentication events itself.

## Error Shapes

Two bodies appear across these operations. An authentication failure carries a machine-readable code to branch on:

```json
{
  "message": "The refresh token is invalid or has expired. Please log in again.",
  "error": "refresh_token_invalid"
}
```

Errors raised while the operation runs — a wrong password, a bad refresh token, a lockout — also carry the problem fields `type`, `title`, `status` and `detail` beside those two. A plain validation failure carries only the problem document, with no `error` field:

```json
{
  "type": "/errors/422",
  "title": "Bad Request",
  "status": 422,
  "detail": "The email field is required."
}
```

Each operation's own page lists the statuses that operation declares. They are not uniform: login declares `403`, refresh does not; the password operations declare no `401` at all.

## Related Resources

- [Authentication](/api/rest-api/admin/authentication) — the full admin token model, API tokens, permissions and domain binding
- [Get My Account](/api/rest-api/admin/profile/get-profile) — read the signed-in admin and which credential answered the call
- [Get Admin Permissions](/api/rest-api/admin/navigation/permissions) — the effective ACL keys for the token in hand
- [Refresh the Access Token (storefront)](/api/rest-api/shop/customers/refresh-token) — the customer-side equivalent, with the same rotation rules
