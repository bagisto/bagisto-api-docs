---
outline: false
apiType: rest
examples:
  - id: admin-list-sessions
    title: List My Active Sessions
    description: Every live login session of the calling admin, newest first, with where each was last used from. isCurrent marks the session of the access token sent.
    request: |
      curl -X GET "https://your-domain.com/api/admin/auth/sessions?per_page=10" \
        -H "Accept: application/json" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 200 OK

      {
        "data": [
          {
            "id": 12,
            "adminId": 3,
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
            "isCurrent": true,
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
        cause: unauthenticated — the access token is missing or invalid, or its session was revoked; or access_token_expired when the token passed its expiry
        solution: Refresh the access token at POST /api/admin/auth/refresh and retry, or log in again when the refresh is refused too.
      - error: 403 Forbidden
        cause: access_token_required — the request carried an API token rather than a login session's access token
        solution: Call it with the accessToken of a login session. An API token has no sessions to list.
  - id: admin-list-sessions-filtered
    title: List My Active Sessions — One Client Type
    description: Narrow the list to one kind of client. Useful for a "sign out my phones" control that leaves the browser alone.
    request: |
      curl -X GET "https://your-domain.com/api/admin/auth/sessions?client_type=mobile&per_page=10" \
        -H "Accept: application/json" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 200 OK

      {
        "data": [
          {
            "id": 12,
            "adminId": 3,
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
            "isCurrent": true,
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
---

# List My Active Sessions

Every live login session of the calling admin, newest first, with where each was last used from. `isCurrent` marks the session of the access token sent. Needs a login session access token.

This is what a "where you're signed in" screen is built from: one row per device the admin has logged in on, each with the address and client it was last seen from, and a [revoke](/api/rest-api/admin/auth/revoke-session) for the ones they do not recognise.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/auth/sessions` | GET |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <accessToken>` — the session access token of the admin whose sessions are listed |
| `Accept` | No | `application/json` |

No ACL key is checked. The token scopes the list to its own admin, and no parameter widens it: an admin cannot see another admin's sessions here whatever their role. Listing **every** admin's sessions is a separate, permission-gated operation under `/api/admin/settings/api-sessions`.

An API token is refused with `403 access_token_required`.

## Query Parameters

| Parameter | Description |
|-----------|-------------|
| `page` | Page number, 1-based. Default `1`. |
| `per_page` | Items per page. Default `10`, capped at `50`. |
| `client_type` | Return only sessions of one client type: `web`, `mobile`, `pos`, `desktop` or `other`. |

`per_page` is clamped rather than refused: a value above 50 returns 50, and a zero or negative value falls back to 10. An unrecognised `client_type` is **ignored** rather than rejected, so a typo returns the unfiltered list instead of an error — check the value client-side if the distinction matters.

## Response Fields

The answer is the `{ data, meta }` envelope, with one object per session. The spec's generated schema shows the bare item array; the provider returns a paginator, so the envelope is what arrives. `skip_null_values` is off for this resource, so every key below is present on every row.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The session id. This is the id [the revoke operation](/api/rest-api/admin/auth/revoke-session) takes. |
| `adminId` | integer | The admin the session belongs to — always the calling admin here. |
| `adminName` | string | That admin's name. |
| `name` | string | The session label, from `device_name` at login, or `null` when none was sent. |
| `clientType` | string | `web`, `mobile`, `pos`, `desktop` or `other`. An unknown value sent at login is stored as `other`. |
| `ipAddress` | string | The client address the session was **created** from. |
| `userAgent` | string | The user agent at creation, truncated to 1023 characters. |
| `lastIpAddress` | string | The client address the session was **last used** from. |
| `lastUserAgent` | string | The user agent on that last request. |
| `lastUsedAt` | string | When the session was last used, ISO-8601. |
| `lastChannel` | string | How it was last used: `rest` or `graphql`. |
| `refreshExpiresAt` | string | When the session's current refresh token expires, ISO-8601. |
| `expiresAt` | string | The absolute end of the session, however often it is refreshed. |
| `revokedAt` | string | Always `null` in this list. |
| `revokedReason` | string | Always `null` in this list. |
| `status` | string | Always `active` in this list. |
| `isCurrent` | boolean | `true` for the session of the access token that made the request. |
| `createdAt` | string | When the session was created — the login, ISO-8601. |
| `message` | string | Always `null` over REST. It carries the confirmation of a GraphQL revoke mutation and has no role here. |

`meta` carries `currentPage`, `perPage`, `lastPage`, `total`, `from` and `to`.

### Live Sessions Only

The list holds sessions that are neither revoked nor past their expiry, which is why `status` is always `active` and the two `revoked*` fields are always `null`. A logged-out or expired session simply stops appearing — there is no history view here, and no parameter that brings one back. Ended sessions are kept in the database for the retention period (30 days by default) for the audit and the admin panel's own screens, not for this endpoint.

Sessions come back **newest first**, ordered by id descending, so the admin's most recent login is the first row.

### Reading `lastUsedAt` and the Addresses

Usage is written at most **once a minute** per session, and immediately when the client address changes. So `lastUsedAt` can lag a busy client by up to a minute, and a session that is being hammered right now shows roughly the same timestamp as one used once in the last minute. It answers "was this device active today", not "is it active this second".

The pair of address fields is the more useful signal: `ipAddress` is where the login happened and `lastIpAddress` where the session is being used now. A session created in one country and last used in another is exactly the row an admin should be revoking, and the two fields together are what makes that visible.

## Related Resources

- [Revoke One of My Sessions](/api/rest-api/admin/auth/revoke-session) — end one row from this list by its `id`
- [Log Out of Every Session](/api/rest-api/admin/auth/logout-all) — end all of them at once
- [Log Out of the Current Session](/api/rest-api/admin/auth/logout) — end the row with `isCurrent: true`
- [Refresh the Access Token](/api/rest-api/admin/auth/refresh) — what moves `lastUsedAt` and `refreshExpiresAt` forward
- [Admin Authentication](/api/rest-api/admin/auth/) — the tag overview, with every default in one table
- [Authentication](/api/rest-api/admin/authentication) — the full admin token model
