---
outline: false
examples:
  - id: list-admin-user-sessions
    title: List Another Admin User's Active Sessions
    description: Every live login session of one admin user, newest first, in the { data, meta } envelope.
    request: |
      curl -X GET "https://your-domain.com/api/admin/settings/users/5/sessions?per_page=10" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
    response: |
      HTTP/1.1 200 OK

      {
        "data": [
          {
            "id": 12,
            "adminId": 5,
            "adminName": "Example Admin",
            "name": "iPhone",
            "clientType": "mobile",
            "ipAddress": "203.0.113.10",
            "userAgent": "ExampleApp/1.0",
            "lastIpAddress": "203.0.113.11",
            "lastUserAgent": "ExampleApp/1.0",
            "lastUsedAt": "2026-10-21T10:05:00+05:30",
            "lastChannel": "rest",
            "refreshExpiresAt": "2026-11-20T10:00:00+05:30",
            "expiresAt": "2027-01-19T10:00:00+05:30",
            "revokedAt": null,
            "revokedReason": null,
            "status": "active",
            "isCurrent": false,
            "createdAt": "2026-10-21T10:00:00+05:30",
            "message": null
          }
        ],
        "meta": {
          "currentPage": 1,
          "perPage": 10,
          "lastPage": 1,
          "total": 1,
          "from": 1,
          "to": 1
        }
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: unauthenticated, access_token_expired, api_token_expired or api_token_revoked — the bearer token is missing, invalid, expired or revoked, or its admin is inactive
        solution: Refresh the access token and retry, or replace a revoked or expired API token.
      - error: 403 Forbidden
        cause: The admin's role does not hold settings.api.sessions
        solution: Grant settings.api.sessions to the role.
      - error: 404 Not Found
        cause: No admin user has this id
        solution: Check the id against GET /api/admin/settings/users. An admin with no live session answers 200 with an empty data array, not 404.
  - id: list-admin-user-sessions-filtered
    title: List Another Admin User's Active Sessions — One Client Type
    description: Narrow one admin's sessions to a single client type, such as the point-of-sale app.
    request: |
      curl -X GET "https://your-domain.com/api/admin/settings/users/5/sessions?client_type=pos&per_page=10" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
    response: |
      HTTP/1.1 200 OK

      {
        "data": [],
        "meta": {
          "currentPage": 1,
          "perPage": 10,
          "lastPage": 1,
          "total": 0,
          "from": null,
          "to": null
        }
      }
---

# List Another Admin User's Active Sessions

Every **live** login session of one admin user, newest first, in the `{ data, meta }` envelope. It answers the question an administrator asks before deactivating an account or investigating a report: where is this person signed in, from which addresses, and until when.

The rows are the same shape [List Every Active Admin API Session](/api/rest-api/admin/settings/api-sessions) returns; this operation is that list scoped to one admin by the path instead of a filter.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/settings/users/{id}/sessions` | GET |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | The admin user id. Digits only — the route matches nothing else. |

An id that belongs to no admin user answers `404`. An admin who exists but has no live session answers `200` with an empty `data` array, which is the distinction a client should act on.

## Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Page number, 1-based. Default `1`. |
| `per_page` | integer | Items per page. Default `10`, maximum `50`. |
| `client_type` | string | One of `web`, `mobile`, `pos`, `desktop` or `other`. |

A `client_type` outside those five is ignored rather than rejected. There is no `admin_id` filter here — the path already names the admin.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <token>` — a login access token or an API token. |
| `Accept` | No | `application/json` |

## Response Fields

`meta` carries `currentPage`, `perPage`, `lastPage`, `total`, `from` and `to`; `from` and `to` are `null` on an empty page. Null values are not stripped from a row, so every field below is present on every row.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The session id. |
| `adminId` | integer | The admin user signed in — the `{id}` from the path. |
| `adminName` | string | That admin's name. |
| `name` | string | The device label the login sent as `device_name`. |
| `clientType` | string | `web`, `mobile`, `pos`, `desktop` or `other`. |
| `ipAddress` | string | The client address the session was created from. |
| `userAgent` | string | The user agent at login. |
| `lastIpAddress` | string | The client address of the latest request in the session. |
| `lastUserAgent` | string | Its user agent. |
| `lastUsedAt` | string | When the session last made a request, ISO-8601. |
| `lastChannel` | string | `rest` or `graphql`. |
| `refreshExpiresAt` | string | When the current refresh token expires — the idle deadline, 30 days out by default. |
| `expiresAt` | string | The session's absolute lifetime, 90 days out by default. |
| `revokedAt` | string | Always `null` here; a revoked session is not listed. |
| `revokedReason` | string | Always `null` here, for the same reason. |
| `status` | string | Always `active` on this list. |
| `isCurrent` | boolean | `true` when the row is the session of the token making the request — only possible when the `{id}` is the caller's own. |
| `createdAt` | string | When the admin logged in. |
| `message` | string | Always `null` on a list. |

A session is listed only while it is unrevoked, inside its absolute lifetime and inside its refresh deadline, so `status` always reads `active`. Ended sessions are kept for the configured retention period and read in *Settings → API Audit*.

## Reading Your Own Sessions Here

The title says *another* admin user, but nothing stops a caller passing **their own id**: the operation checks the permission and that the admin exists, not that the admin is somebody else. Do it and `isCurrent` marks the session the request was made with.

That is a convenience, not the way to read your own sessions. The two differ in what they require:

| | `GET /api/admin/settings/users/{id}/sessions` | `GET /api/admin/auth/sessions` |
|---|---|---|
| Whose sessions | Any admin user named in the path | Only the signed-in admin's |
| Permission | `settings.api.sessions` | None — any valid token |
| Filters | `page`, `per_page`, `client_type` | `page`, `per_page`, `client_type` |
| Fails with `404` | An id that belongs to no admin | — |

An app showing a person their own devices should call [`GET /api/admin/auth/sessions`](/api/rest-api/admin/auth/list-sessions), which needs no permission and cannot be pointed at anyone else. Reserve this operation for a back-office screen that looks at other people's accounts.

## Permission

`settings.api.sessions`.

The key is store-wide: a role holding it can read the sessions of **any** admin user, including admins senior to the caller. There is no `manage_others` sibling and no role comparison, so grant it only to roles that are meant to administer accounts.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `401` | `unauthenticated` | The bearer token is missing or invalid, its session was revoked, or its admin is inactive. |
| `401` | `access_token_expired` | The access token expired — refresh it and retry. |
| `401` | `api_token_expired` / `api_token_revoked` | The API token expired or was revoked. |
| `403` | *(problem document)* | The role lacks `settings.api.sessions`. |
| `404` | *(problem document)* | No admin user has this id. |

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Admin user not found."
}
```

## Related Resources

- [Revoke Every Session of an Admin User](/api/rest-api/admin/settings/users/revoke-sessions) — end the sessions this call lists
- [List Every Active Admin API Session](/api/rest-api/admin/settings/api-sessions) — the same rows across every admin
- [List My Active Sessions](/api/rest-api/admin/auth/list-sessions) — the caller's own sessions, without a permission
- [Get an Admin User](/api/rest-api/admin/settings/users/detail) — the account behind the `{id}`
- [Admin Authentication](/api/rest-api/admin/authentication) — session lifetimes and the authentication errors
