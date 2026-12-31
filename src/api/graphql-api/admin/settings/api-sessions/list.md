---
outline: false
examples:
  - id: gql
    title: List Every Active Admin API Session
    description: Every live login session of every admin user, newest first. Select _id rather than id — this resource is exposed as a collection only, so its Relay node id is a generated IRI that resolves to nothing.
    query: |
      query AdminApiSessions($first: Int, $after: String) {
        adminApiSessions(first: $first, after: $after) {
          edges {
            cursor
            node {
              _id
              adminId
              adminName
              name
              clientType
              status
              isCurrent
              ipAddress
              userAgent
              lastIpAddress
              lastUserAgent
              lastUsedAt
              lastChannel
              refreshExpiresAt
              expiresAt
              revokedAt
              revokedReason
              createdAt
            }
          }
          pageInfo {
            hasNextPage
            hasPreviousPage
            startCursor
            endCursor
          }
          totalCount
        }
      }
    variables: |
      {
        "first": 10
      }
    response: |
      {
        "data": {
          "adminApiSessions": {
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "_id": 12,
                  "adminId": 3,
                  "adminName": "Example Admin",
                  "name": "iPhone",
                  "clientType": "mobile",
                  "status": "active",
                  "isCurrent": false,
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
                  "createdAt": "2026-10-21T10:00:00+05:30"
                }
              }
            ],
            "pageInfo": {
              "hasNextPage": false,
              "hasPreviousPage": false,
              "startCursor": "MA==",
              "endCursor": "MA=="
            },
            "totalCount": 1
          }
        }
      }
  - id: filtered
    title: Filtered by Admin and Client Type
    description: Narrow to one admin's mobile sessions. Filters combine with logical AND.
    query: |
      query AdminApiSessions($first: Int, $admin_id: Int, $client_type: String) {
        adminApiSessions(first: $first, admin_id: $admin_id, client_type: $client_type) {
          edges {
            node {
              _id
              adminId
              adminName
              name
              clientType
              lastUsedAt
              lastIpAddress
              expiresAt
            }
          }
          totalCount
        }
      }
    variables: |
      {
        "first": 10,
        "admin_id": 3,
        "client_type": "mobile"
      }
    response: |
      {
        "data": {
          "adminApiSessions": {
            "edges": [
              {
                "node": {
                  "_id": 12,
                  "adminId": 3,
                  "adminName": "Example Admin",
                  "name": "iPhone",
                  "clientType": "mobile",
                  "lastUsedAt": "2026-10-21T10:05:00+05:30",
                  "lastIpAddress": "203.0.113.11",
                  "expiresAt": "2027-01-19T10:00:00+05:30"
                }
              }
            ],
            "totalCount": 1
          }
        }
      }
---

# List Every Active Admin API Session

Returns every live login session of **every** admin user, newest first — the store-wide view of who is signed in, from which device, and where their access tokens were last used. This is the security screen: an unfamiliar `lastIpAddress`, or a session nobody recognises, is what it exists to surface.

For one admin's sessions, use [`adminSettingsUserSessions`](./user-sessions.md); for the caller's own, [`adminSessions`](/api/graphql-api/admin/authentication#logging-out-and-managing-sessions).

New here? Read the [API Sessions overview](./) for how a session differs from an API token and what each field means.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `adminApiSessions` | QueryCollection | List every admin's live sessions, with cursor pagination |

## Arguments

All arguments are optional and combine in one query.

### Pagination

| Argument | Type | Description |
|----------|------|-------------|
| `first` | `Int` | Page size. Default `10`, maximum `50`; a value of `0` or less falls back to `10`. |
| `after` | `String` | The previous page's `pageInfo.endCursor`, sent with the same `first`. |

`last` and `before` are declared by the schema because every cursor connection declares them, but this collection ignores them — paginate forward with `first` and `after`.

### Filters

| Argument | Type | Match | Example |
|----------|------|-------|---------|
| `admin_id` | `Int` | Exact — the admin the session belongs to. | `3` |
| `client_type` | `String` | Exact — `web`, `mobile`, `pos`, `desktop` or `other`. | `"mobile"` |

## Response fields

Every field of `AdminApiSession` resolves on a listing row. See the [overview](./#field-meanings) for what each one means, and [Why a session ended](./#why-a-session-ended) for the `revokedReason` values.

Select **`_id`**, not `id`. This resource is exposed as a collection only, with no single-record route, so its Relay node id is a generated IRI that addresses nothing — see [Identifiers](/api/graphql-api/identifiers#when-id-is-not-an-address-you-can-fetch).

`message` is `null` here; it carries text only on a revoke.

## Errors

| Condition | Result |
|-----------|--------|
| The role lacks `settings.api.sessions` | HTTP `200`, a permission entry in `errors[]`, `null` in `data` |
| Called with no credential, or an expired or revoked one | HTTP `401` with a plain JSON body — see the [Authentication errors table](/api/graphql-api/admin/authentication#errors) |

Requires the `settings.api.sessions` permission.

## Related

- [List Another Admin User's Active Sessions](./user-sessions.md)
- [Revoke Every Session of an Admin User](./user-sessions-revoke.md)
- [List API Tokens](/api/graphql-api/admin/settings/api-tokens/list) — the other kind of credential
