---
outline: false
apiType: rest
examples:
  - id: admin-revoke-session
    title: Revoke One of My Sessions
    description: End one live session of the calling admin by its id — a lost phone, say — without disturbing the others. The answer has no body.
    request: |
      curl -X DELETE "https://your-domain.com/api/admin/auth/sessions/12" \
        -H "Accept: application/json" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 204 No Content
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated — the access token is missing or invalid, or its session was revoked; or access_token_expired when the token passed its expiry
        solution: Refresh the access token at POST /api/admin/auth/refresh and retry, or log in again when the refresh is refused too.
      - error: 403 Forbidden
        cause: access_token_required — the request carried an API token rather than a login session's access token
        solution: Call it with the accessToken of a login session.
      - error: 403 Forbidden
        cause: The session belongs to another admin
        solution: Revoke an id from GET /api/admin/auth/sessions.
      - error: 404 Not Found
        cause: No session has this id — it was already revoked, has expired or never existed
        solution: Re-read GET /api/admin/auth/sessions and revoke an id from that list. Treat it as already done rather than as a failure.
---

# Revoke One of My Sessions

Revokes one live session of the calling admin, for example a lost phone; its access and refresh tokens stop working at once. Revoking the current session logs it out.

It is the per-row action beside [the session list](/api/rest-api/admin/auth/list-sessions): the surgical alternative to [logging out of every session](/api/rest-api/admin/auth/logout-all), which costs every other device a fresh login.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/auth/sessions/{id}` | DELETE |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | The session id, as `id` in the session list. The route accepts digits only, so a non-numeric id does not reach the operation at all. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <accessToken>` — a live session access token of the admin who owns the session |
| `Accept` | No | `application/json` |

No ACL key is checked, and none is needed: the operation acts on **the caller's own sessions only**. Another admin's session id is refused with `403`. Revoking another admin's sessions is a different, permission-gated operation under `/api/admin/settings/users/{id}/sessions`.

An API token is refused with `403 access_token_required`.

## Response

`204 No Content`. There is no body to read — the status is the whole answer. The revoked session is simply gone from the next session list.

Over GraphQL the same mutation returns the revoked session with a confirmation `message`; the REST operation deliberately returns nothing.

## What the Revoke Reaches

| Credential | After the call |
|---|---|
| The session's access token | Refused on the next request with `401 unauthenticated` |
| The session's refresh token | Refused by [`POST /api/admin/auth/refresh`](/api/rest-api/admin/auth/refresh) with `401 refresh_token_invalid` |
| The caller's own session, when it is not the one revoked | Untouched, so the admin stays signed in and can revoke the next row |
| Other sessions, and the admin's API tokens | Untouched |

The session row is kept, marked revoked with the reason `logout`, and deleted after the retention period. The revocation is recorded under *Settings → API Audit*.

**Revoking the current session is allowed**, and it is equivalent to [logging out](/api/rest-api/admin/auth/logout): the access token that made the request is dead by the time the `204` is read. A session list screen should either exclude the row with `isCurrent: true` from its revoke control or warn before using it, because the admin's own session is the one row whose revoke changes the page they are standing on.

## Treating `404` as Done

A `404` means no session has that id, or it was revoked or expired since the list was read — a stale list is the common case, not an error in the request. An id that belongs to another admin answers `403`.

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Session not found."
}
```

For a revoke, the outcome the admin asked for already holds in every one of those cases, so the useful handling is to refresh the list and show it, not to report a failure. A second revoke of the same id answers `404` for the same reason: the operation is not idempotent in its status code, only in its effect.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `204` | — | Session revoked; its access and refresh tokens stop working at once. |
| `401` | `unauthenticated` | The access token is missing or invalid, or its session was revoked. |
| `401` | `access_token_expired` | The access token passed its expiry — refresh it and retry. |
| `403` | `access_token_required` | Called with an API token. |
| `403` | — | The session belongs to another admin. |
| `404` | — | No session has this id. A problem document, with no `error` field. |

The operation declares no `422` and no `400`: the route's digits-only requirement means a malformed id never becomes a validation failure, it simply does not match the route.

## Related Resources

- [List My Active Sessions](/api/rest-api/admin/auth/list-sessions) — where the `id` comes from
- [Log Out of Every Session](/api/rest-api/admin/auth/logout-all) — revoke all of them in one call
- [Log Out of the Current Session](/api/rest-api/admin/auth/logout) — the purpose-built way to end the caller's own session
- [Refresh the Access Token](/api/rest-api/admin/auth/refresh) — what a revoked session's refresh token can no longer do
- [Admin Authentication](/api/rest-api/admin/auth/) — the tag overview, with every default in one table
- [Authentication](/api/rest-api/admin/authentication) — the full admin token model
