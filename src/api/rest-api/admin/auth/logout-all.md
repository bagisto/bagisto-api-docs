---
outline: false
apiType: rest
examples:
  - id: admin-logout-all
    title: Log Out of Every Session
    description: Revoke every session of the signed-in admin on every device, the current one included, and report how many were ended.
    request: |
      curl -X POST "https://your-domain.com/api/admin/auth/logout-all" \
        -H "Accept: application/json" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 200 OK

      {
        "success": true,
        "message": "You have been logged out of every session.",
        "revoked": 3
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated — the access token is missing or invalid, or its session was already revoked; or access_token_expired when the token passed its expiry
        solution: Clear the stored tokens. If other sessions still need ending, log in again and repeat the call.
      - error: 403 Forbidden
        cause: access_token_required — the request carried an API token rather than a login session's access token
        solution: Call it with the accessToken of a login session. An API token has no sessions to end.
---

# Log Out of Every Session

Revokes every session of the signed-in admin, on every device, including the current one. Needs a login session access token, not an API token.

This is the "sign out everywhere" control — the one an admin reaches for after losing a device or suspecting a stolen token, when ending the session in front of them is not enough. It is also the blunt instrument: it costs every other device a fresh login, so offer [the session list](/api/rest-api/admin/auth/list-sessions) and a single revoke beside it for the cases where one device is the problem.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/auth/logout-all` | POST |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <accessToken>` — any live session of the admin whose sessions are to be ended |
| `Accept` | No | `application/json` |

No ACL key is checked. The operation reaches only the sessions of the admin the token belongs to; there is no parameter that widens it to another admin, and no permission that would.

An API token is refused with `403 access_token_required` — it belongs to no login session, so it has none to revoke. Revoking an admin's sessions **on their behalf** is a different operation, under `/api/admin/settings/users/{id}/sessions`, and that one is permission-gated.

## Request Body

None. The spec declares the body as not required and its example is an empty object, so a bare `curl -X POST` with the bearer token works.

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true`. A failure is an HTTP error, not `success: false`. |
| `message` | string | The translated confirmation, "You have been logged out of every session." by default. |
| `revoked` | integer | How many sessions were ended, **the current one included**. |

`revoked` is a count of live sessions at the moment of the call, so it is `1` for an admin signed in only here and higher for each other device. It is worth surfacing: "Signed out of 3 sessions" tells the admin something they could not otherwise see, and a `1` where they expected more is a hint that the other devices were already expired rather than active.

## What It Reaches

| Credential | After the call |
|---|---|
| Every session of this admin, including the current one | Revoked with the reason `logout_all`; their access tokens answer `401 unauthenticated` and their refresh tokens `401 refresh_token_invalid` |
| The admin's API tokens | **Untouched.** An API token is not a session and survives this call |
| Other admins' sessions | Untouched |

To stop an API token as well, revoke it under `/api/admin/settings/api-tokens/{id}`; no authentication operation ends one.

The current session is revoked along with the rest, so the access token that made this request is dead by the time the answer is read. Expect the next request on it to answer `401` — the response to this call is the last thing that token does.

Every revocation is recorded under *Settings → API Audit* as a single `logout_all` event carrying the count.

## Related Resources

- [Log Out of the Current Session](/api/rest-api/admin/auth/logout) — end only the session in hand
- [Revoke One of My Sessions](/api/rest-api/admin/auth/revoke-session) — end one other device without disturbing the rest
- [List My Active Sessions](/api/rest-api/admin/auth/list-sessions) — decide which of the two is needed
- [Log In with Email and Password](/api/rest-api/admin/auth/login) — sign in again afterwards
- [Admin Authentication](/api/rest-api/admin/auth/) — the tag overview, with every default in one table
- [Authentication](/api/rest-api/admin/authentication) — the full admin token model
