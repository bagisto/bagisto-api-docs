---
outline: false
examples:
  - id: gql
    title: List API Tokens
    description: The API tokens server integrations use, newest first — revoked and expired ones included. Without settings.api.tokens.manage_others only the caller's own tokens come back.
    query: |
      query AdminApiTokens($first: Int, $after: String) {
        adminApiTokens(first: $first, after: $after) {
          edges {
            cursor
            node {
              id
              _id
              name
              tokenPreview
              adminId
              adminName
              createdByAdminId
              createdByName
              status
              isCurrent
              domain
              resolvedIps
              resolvedAt
              domainMismatchCount
              lastDomainMismatchAt
              expiresAt
              lastUsedAt
              lastIpAddress
              lastUserAgent
              lastChannel
              revokedAt
              revokedReason
              revokedByAdminId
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
          "adminApiTokens": {
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "id": "/api/admin/settings/api-tokens/4",
                  "_id": 4,
                  "name": "ERP sync",
                  "tokenPreview": "x2Qk9fLw",
                  "adminId": 3,
                  "adminName": "ERP Integration",
                  "createdByAdminId": 1,
                  "createdByName": "Example Admin",
                  "status": "active",
                  "isCurrent": false,
                  "domain": "erp.example.com",
                  "resolvedIps": ["203.0.113.20"],
                  "resolvedAt": "2026-10-21T10:05:00+05:30",
                  "domainMismatchCount": 0,
                  "lastDomainMismatchAt": null,
                  "expiresAt": "2027-10-21T23:59:59+05:30",
                  "lastUsedAt": "2026-10-21T10:05:00+05:30",
                  "lastIpAddress": "203.0.113.20",
                  "lastUserAgent": "ExampleErp/2.1",
                  "lastChannel": "rest",
                  "revokedAt": null,
                  "revokedReason": null,
                  "revokedByAdminId": null,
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
    title: Filtered by Admin and Status
    description: Narrow the list to one admin's revoked tokens. Filters combine with logical AND. Filtering by admin_id needs settings.api.tokens.manage_others — without it the list is the caller's own tokens whatever is sent.
    query: |
      query AdminApiTokens($first: Int, $admin_id: Int, $status: String, $domain: String) {
        adminApiTokens(first: $first, admin_id: $admin_id, status: $status, domain: $domain) {
          edges {
            node {
              _id
              name
              tokenPreview
              adminId
              status
              domain
              revokedAt
              revokedReason
              revokedByAdminId
            }
          }
          totalCount
        }
      }
    variables: |
      {
        "first": 10,
        "admin_id": 3,
        "status": "revoked"
      }
    response: |
      {
        "data": {
          "adminApiTokens": {
            "edges": [
              {
                "node": {
                  "_id": 2,
                  "name": "Old warehouse job",
                  "tokenPreview": "7hTv1Qab",
                  "adminId": 3,
                  "status": "revoked",
                  "domain": null,
                  "revokedAt": "2026-09-30T18:20:11+05:30",
                  "revokedReason": "revoked_by_admin",
                  "revokedByAdminId": 1
                }
              }
            ],
            "totalCount": 1
          }
        }
      }
---

# List API Tokens

Returns the API tokens server integrations authenticate with, **newest first**, with revoked and expired ones included — the list is the audit trail as much as the inventory, so a revoked token stays visible.

The token string is never returned. Each row carries `tokenPreview`, the last characters, which is what the admin panel shows too.

New here? Read the [API Tokens overview](./) for what a token is, how it is created, and how domain binding works.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `adminApiTokens` | QueryCollection | List API tokens with cursor pagination |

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
| `admin_id` | `Int` | Exact — the admin the token acts as. Only effective with `settings.api.tokens.manage_others`. | `3` |
| `status` | `String` | Exact — `active`, `expired` or `revoked`. An unknown value is ignored rather than refused. | `"revoked"` |
| `domain` | `String` | Exact, after the server normalises the host the same way it stores it. | `"erp.example.com"` |

## Response fields

Every field of `AdminApiToken` resolves on a listing row. See the [overview](./#field-meanings) for what each one means.

`resolvedIps` is `Iterable` — opaque JSON. Select it **bare**, with no sub-selection; it comes back as an array of address strings, or `null` for a token that is not bound to a domain.

`message` is `null` here. It carries text only on the [revoke mutation](./delete.md).

## Errors

| Condition | Result |
|-----------|--------|
| The role lacks `settings.api.tokens` | HTTP `200`, a permission entry in `errors[]`, `null` in `data` |
| Called with no credential, or an expired or revoked one | HTTP `401` with a plain JSON body — see the [Authentication errors table](/api/graphql-api/admin/authentication#errors) |

Requires the `settings.api.tokens` permission, plus `settings.api.tokens.manage_others` to see other admins' tokens.

## Related

- [Get an API Token](./detail.md)
- [Revoke an API Token](./delete.md)
- [List Every Active Admin API Session](/api/graphql-api/admin/settings/api-sessions/list) — the other kind of credential
