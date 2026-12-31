---
outline: false
apiType: rest
examples:
  - id: admin-logout
    title: Log Out of the Current Session
    description: Revoke the session the access token belongs to. The call takes no body, so a bare POST with the bearer token is enough.
    request: |
      curl -X POST "https://your-domain.com/api/admin/auth/logout" \
        -H "Accept: application/json" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 200 OK

      {
        "success": true,
        "message": "You have been logged out."
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated — the access token is missing or invalid, or its session was already revoked; or access_token_expired when the token passed its expiry
        solution: Treat the session as already ended and clear the stored tokens. There is nothing left to log out of.
      - error: 403 Forbidden
        cause: access_token_required — the request carried an API token rather than a login session's access token
        solution: Call it with the accessToken of a login session. An API token has no session to end.
---

# Log Out of the Current Session

Revokes the session the access token belongs to, so its access and refresh tokens stop working at once. Needs a login session access token, not an API token.

Revocation is immediate and server-side: the access token is not merely forgotten by the client but refused on the next request, and the session's refresh token can no longer be exchanged. A client that only drops its stored tokens leaves a usable pair behind for up to fifteen minutes, which is the reason to make this call rather than skip it.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/auth/logout` | POST |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <accessToken>` — the access token of the session to end |
| `Accept` | No | `application/json` |

No ACL key is checked. The operation acts on the caller's own session, so the access token itself is the whole authorization: it names the session and nothing else can be reached through it.

It does require a **session** access token. The operation's security scheme is `adminAccessToken`, and a request carrying an API token is refused with `403 access_token_required` — an API token belongs to no login session, so there is nothing for this call to revoke.

## Request Body

None. The spec declares the body as not required and its example is an empty object, so a bare `curl -X POST` with the bearer token works. Any keys sent are ignored.

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true`. A failed logout is an HTTP error, not `success: false`. |
| `message` | string | The translated confirmation, "You have been logged out." by default. Show it or ignore it; do not match on its text. |

## What the Session Takes With It

Revoking the session invalidates both of its tokens together.

| Credential | After logout |
|---|---|
| The access token sent | Refused on the next request with `401 unauthenticated` |
| The session's refresh token | Refused by [`POST /api/admin/auth/refresh`](/api/rest-api/admin/auth/refresh) with `401 refresh_token_invalid` |
| The admin's other sessions | Untouched — other devices stay signed in |
| The admin's API tokens | Untouched — they are not sessions |

The session row itself is kept, marked revoked with the reason `logout`, and deleted by the prune command after the retention period — 30 days by default, set under **Configuration → API → Admin Authentication → Data Retention**. It is gone from [the session list](/api/rest-api/admin/auth/list-sessions) straight away, which shows live sessions only.

The logout is recorded under *Settings → API Audit*, with the admin, the session and the client address.

## Logging Out Idempotently

The second logout with the same token answers `401 unauthenticated`, not `200` — once the session is revoked, the token no longer authenticates anything, including this call. Treat both answers as success in the interface: whether the server ended the session now or had already ended it, the outcome the admin asked for holds.

The same applies to `401 access_token_expired`. Do not refresh and retry the logout: the refresh would extend the session you are trying to end. Clear the stored tokens and move on, or, if the session really must be revoked server-side, refresh first and then log out with the new access token.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `400` | — | Invalid input. |
| `401` | `unauthenticated` | The access token is missing or invalid, or its session was already revoked. |
| `401` | `access_token_expired` | The access token passed its expiry. |
| `403` | `access_token_required` | Called with an API token. |
| `422` | — | Validation error. |

```json
{
  "message": "Unauthenticated.",
  "error": "unauthenticated"
}
```

The bearer check refuses a request before the operation runs, so its body carries `message` and `error` only — no `type`, `title`, `status` or `detail`.

## Related Resources

- [Log Out of Every Session](/api/rest-api/admin/auth/logout-all) — end this admin's sessions on every device
- [Revoke One of My Sessions](/api/rest-api/admin/auth/revoke-session) — end a session other than this one
- [List My Active Sessions](/api/rest-api/admin/auth/list-sessions) — see what is still signed in
- [Log In with Email and Password](/api/rest-api/admin/auth/login) — start a session again
- [Admin Authentication](/api/rest-api/admin/auth/) — the tag overview, with every default in one table
- [Authentication](/api/rest-api/admin/authentication) — the full admin token model
