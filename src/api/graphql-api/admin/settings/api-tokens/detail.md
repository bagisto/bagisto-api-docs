---
outline: false
examples:
  - id: gql
    title: Get an API Token
    description: One API token, with where it was last used from and the addresses its bound domain last resolved to.
    query: |
      query AdminApiToken($id: ID!) {
        adminApiToken(id: $id) {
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
    variables: |
      {
        "id": "/api/admin/settings/api-tokens/4"
      }
    response: |
      {
        "data": {
          "adminApiToken": {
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
      }
---

# Get an API Token

Returns a single API token by id — its status and expiry, the admin it acts as, where it was last used from, and, for a token bound to a domain, the addresses that domain last resolved to and how often a request was refused for coming from somewhere else.

The token string is never returned by this or any other operation. `tokenPreview` is the last characters, enough to recognise which token a row is.

New here? Read the [API Tokens overview](./) for what a token is, how it is created, and how domain binding works.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `adminApiToken(id: ID!)` | Query | Fetch one API token |

## Arguments

| Argument | Type | Required | Notes |
|----------|------|----------|-------|
| `id` | `ID!` | yes | The resource IRI — `/api/admin/settings/api-tokens/{id}`. A bare numeric id is also accepted; the server reads the trailing segment either way. |

Discover valid ids with [`adminApiTokens`](./list.md).

## Response fields

Every field of `AdminApiToken` resolves. See the [overview](./#field-meanings) for what each one means.

`resolvedIps` is `Iterable` — opaque JSON. Select it **bare**, with no sub-selection; it comes back as an array of address strings, or `null` for a token that is not bound to a domain.

`message` is `null` here. It carries text only on the [revoke mutation](./delete.md).

## Errors

| Condition | Result |
|-----------|--------|
| No token the caller may see has this id | not-found entry in `errors[]`, `null` in `data` |
| Another admin's token, without `settings.api.tokens.manage_others` | the same not-found entry — the token's existence is not disclosed |
| The role lacks `settings.api.tokens` | permission entry in `errors[]` |

Requires the `settings.api.tokens` permission, plus `settings.api.tokens.manage_others` to read another admin's token.

## Related

- [List API Tokens](./list.md)
- [Revoke an API Token](./delete.md)
