---
outline: false
examples:
  - id: list-admin-api-sessions
    title: List Every Active Admin API Session
    description: Every live login session of every admin user, newest first, in the { data, meta } envelope.
    request: |
      curl -X GET "https://your-domain.com/api/admin/settings/api-sessions?per_page=10" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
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
        cause: unauthenticated, access_token_expired, api_token_expired or api_token_revoked — the bearer token is missing, invalid, expired or revoked, or its admin is inactive
        solution: Refresh the access token and retry, or replace a revoked or expired API token.
      - error: 403 Forbidden
        cause: The admin's role does not hold settings.api.sessions
        solution: Grant settings.api.sessions to the role.
  - id: list-admin-api-sessions-filtered
    title: List Every Active Admin API Session — One Admin, One Client Type
    description: Narrow the list to the mobile sessions of a single admin user. The two filters combine.
    request: |
      curl -X GET "https://your-domain.com/api/admin/settings/api-sessions?admin_id=3&client_type=mobile&per_page=10" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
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

# List Every Active Admin API Session

Every **live** login session of every admin user, newest first, in the `{ data, meta }` envelope. This is the store-wide view that *Settings → API Sessions* draws: who is signed in to the admin API, from which device and address, and until when.

A session is created by a login and holds the access and refresh tokens an app renews itself with. Only sessions that can still authenticate a request are listed — see [What "Active" Means](#what-active-means) below.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/settings/api-sessions` | GET |

## Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Page number, 1-based. Default `1`. |
| `per_page` | integer | Items per page. Default `10`, maximum `50`. |
| `admin_id` | integer | Only the sessions of this admin user. |
| `client_type` | string | One of `web`, `mobile`, `pos`, `desktop` or `other`. |

A `client_type` outside those five, and an `admin_id` of `0` or less, are ignored rather than rejected — the filter is dropped and the unfiltered list comes back.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <token>` — a login access token or an API token. |
| `Accept` | No | `application/json` |

## Response Fields

The envelope is `{ "data": [ ... ], "meta": { ... } }`, with `meta` carrying `currentPage`, `perPage`, `lastPage`, `total`, `from` and `to`. Null values are not stripped, so every field below is present on every row.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The session id. |
| `adminId` | integer | The admin user signed in. |
| `adminName` | string | That admin's name. |
| `name` | string | The device label the login sent as `device_name`. |
| `clientType` | string | `web`, `mobile`, `pos`, `desktop` or `other`. A login that sends none, or an unknown one, is stored as `other`. |
| `ipAddress` | string | The client address the session was **created** from. |
| `userAgent` | string | The user agent at login. |
| `lastIpAddress` | string | The client address of the latest request in the session. |
| `lastUserAgent` | string | Its user agent. |
| `lastUsedAt` | string | When the session last made a request, ISO-8601. |
| `lastChannel` | string | `rest` or `graphql`. |
| `refreshExpiresAt` | string | When the session's current refresh token expires — the idle deadline, 30 days out by default. |
| `expiresAt` | string | The session's absolute lifetime, 90 days out by default, however often it is refreshed. |
| `revokedAt` | string | Always `null` here; a revoked session is not listed. |
| `revokedReason` | string | Always `null` here, for the same reason. |
| `status` | string | Always `active` on this list. |
| `isCurrent` | boolean | `true` on the one row that is the session of the token making this request. |
| `createdAt` | string | When the admin logged in. |
| `message` | string | Always `null` on a list. |

Comparing `ipAddress` with `lastIpAddress` is the quickest signal of a session that has moved since it was created.

## What "Active" Means

A session appears only while it can still authenticate or renew a request. Three conditions all have to hold:

| Condition | Field |
|---|---|
| It has not been revoked | `revokedAt` is null |
| It has not reached its absolute lifetime | `expiresAt` is in the future |
| It has not sat unused past its refresh deadline | `refreshExpiresAt` is null or in the future |

That is why `status`, `revokedAt` and `revokedReason` carry no information on this list: a session that failed any of the three is simply absent. Ended sessions are kept for a configurable retention period and can be read in *Settings → API Audit*, not here.

## Permission

`settings.api.sessions`.

The key is not scoped to an admin: a role holding it sees **every** admin's sessions, the caller's own among them, and `isCurrent` is how a client picks its own row out. There is no `manage_others` sibling for sessions as there is for API tokens.

## Scope of This Endpoint

| What you want | Call |
|---|---|
| Every admin's live sessions | `GET /api/admin/settings/api-sessions` — this page |
| One named admin's live sessions | [`GET /api/admin/settings/users/{id}/sessions`](/api/rest-api/admin/settings/users/sessions) |
| Only the signed-in admin's own sessions | [`GET /api/admin/auth/sessions`](/api/rest-api/admin/auth/list-sessions) — no ACL key, any valid token |
| End every session of one admin | [`DELETE /api/admin/settings/users/{id}/sessions`](/api/rest-api/admin/settings/users/revoke-sessions) |

This endpoint has **no revoke counterpart of its own** — the API declares no per-session delete beneath it. A single session can be ended only by the admin who owns it, through `DELETE /api/admin/auth/sessions/{id}`; an administrator acting on someone else ends all of that admin's sessions at once.

Customers' storefront sessions are a separate resource under `/api/admin/customers/api-sessions`, gated on `customers.api_sessions`.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `401` | `unauthenticated` | The bearer token is missing or invalid, its session was revoked, or its admin is inactive. |
| `401` | `access_token_expired` | The access token expired — refresh it and retry. |
| `401` | `api_token_expired` / `api_token_revoked` | The API token expired or was revoked. |
| `403` | *(problem document)* | The role lacks `settings.api.sessions`. |
| `403` | `api_token_domain_mismatch` | The API token was used from a domain it is not bound to. |

A permission refusal carries no `error` field:

```json
{
  "type": "/errors/403",
  "title": "Forbidden",
  "status": 403,
  "detail": "You do not have permission to manage admin API sessions."
}
```

## Related Resources

- [List Another Admin User's Active Sessions](/api/rest-api/admin/settings/users/sessions) — the same rows for one admin
- [Revoke Every Session of an Admin User](/api/rest-api/admin/settings/users/revoke-sessions) — end them
- [List My Active Sessions](/api/rest-api/admin/auth/list-sessions) — the caller's own sessions, without a permission
- [List API Tokens](/api/rest-api/admin/settings/api-tokens/list) — the other credential, for server integrations
- [Admin Authentication](/api/rest-api/admin/authentication) — login, refresh, lifetimes and every authentication error
