---
outline: false
examples:
  - id: gql
    title: List Another Admin User's Active Sessions
    description: One admin user's live login sessions, newest first. admin_id is required. Select _id rather than id — this resource is exposed as a collection only, so its Relay node id is a generated IRI that resolves to nothing.
    query: |
      query AdminSettingsUserSessions($admin_id: Int!, $first: Int, $after: String) {
        adminSettingsUserSessions(admin_id: $admin_id, first: $first, after: $after) {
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
        "admin_id": 5,
        "first": 10
      }
    response: |
      {
        "data": {
          "adminSettingsUserSessions": {
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "_id": 12,
                  "adminId": 5,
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
---

# List Another Admin User's Active Sessions

Returns the live login sessions of **one** admin user, newest first — the per-user view behind the Sessions panel on an admin user's screen. Reach for it before [revoking everything](./user-sessions-revoke.md): the device labels, client types and last-used columns are what tell you whether a session is a forgotten laptop or something worse.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `adminSettingsUserSessions(admin_id: Int!)` | QueryCollection | List one admin user's live sessions, with cursor pagination |

## Arguments

| Argument | Type | Required | Notes |
|----------|------|----------|-------|
| `admin_id` | `Int!` | yes | The admin user whose sessions to list — a **numeric** admin id, not an IRI. |
| `client_type` | `String` | no | Exact match — `web`, `mobile`, `pos`, `desktop` or `other`. |
| `first` | `Int` | no | Page size. Default `10`, maximum `50`; a value of `0` or less falls back to `10`. |
| `after` | `String` | no | The previous page's `pageInfo.endCursor`, sent with the same `first`. |

`admin_id` is the one required argument on this query — the schema declares it `Int!`. `last` and `before` are declared because every cursor connection declares them, but this collection ignores them.

Discover admin ids with [`adminSettingsUsers`](/api/graphql-api/admin/settings/users/list).

## Response fields

Every field of `AdminSettingsUserSession` resolves on a listing row — the same field set as every other admin session. See the [API Sessions overview](./#field-meanings) for what each one means, and [Why a session ended](./#why-a-session-ended) for the `revokedReason` values.

Select **`_id`**, not `id`. This resource is exposed as a collection only, with no single-record route, so its Relay node id is a generated IRI that addresses nothing — see [Identifiers](/api/graphql-api/identifiers#when-id-is-not-an-address-you-can-fetch).

`isCurrent` is `true` only when the caller is reading their own sessions through this query and one of them is the session the request was made with.

## Errors

| Condition | Result |
|-----------|--------|
| No admin user has this `admin_id` | not-found entry in `errors[]`, `null` in `data` |
| The role lacks `settings.api.sessions` | permission entry in `errors[]` |

Requires the `settings.api.sessions` permission.

## Related

- [Revoke Every Session of an Admin User](./user-sessions-revoke.md)
- [List Every Active Admin API Session](./list.md)
- [Get an Admin User](/api/graphql-api/admin/settings/users/detail)
