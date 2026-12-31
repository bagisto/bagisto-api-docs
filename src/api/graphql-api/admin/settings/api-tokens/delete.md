---
outline: false
examples:
  - id: gql
    title: Revoke an API Token
    description: Revokes the token and answers with the revoked row, so the new status and the revoke trail come back in the same round trip.
    query: |
      mutation DeleteAdminApiToken($input: deleteAdminApiTokenInput!) {
        deleteAdminApiToken(input: $input) {
          adminApiToken {
            id
            _id
            name
            tokenPreview
            adminId
            status
            revokedAt
            revokedReason
            revokedByAdminId
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "id": "/api/admin/settings/api-tokens/4"
        }
      }
    response: |
      {
        "data": {
          "deleteAdminApiToken": {
            "adminApiToken": {
              "id": "/api/admin/settings/api-tokens/4",
              "_id": 4,
              "name": "ERP sync",
              "tokenPreview": "x2Qk9fLw",
              "adminId": 3,
              "status": "revoked",
              "revokedAt": "2026-10-22T11:14:02+05:30",
              "revokedReason": "revoked_by_admin",
              "revokedByAdminId": 1,
              "message": "The API token has been revoked."
            }
          }
        }
      }
---

# Revoke an API Token

Revokes an API token. The next request that presents it is answered with `401` and `api_token_revoked`, and there is no way to un-revoke — issue a new token instead.

**The row is not deleted.** Despite the `delete` prefix the mutation marks the token revoked and leaves it in place for the audit trail, which is why the response can hand back `status`, `revokedAt`, `revokedReason` and `revokedByAdminId`, and why the token keeps appearing in [`adminApiTokens`](./list.md).

New here? Read the [API Tokens overview](./) for what a token is and who may manage whose.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `deleteAdminApiToken(input:)` | Mutation | Revoke an API token |

## Input

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | `ID!` | yes | The resource IRI — `/api/admin/settings/api-tokens/{id}`. A bare numeric id is also accepted. |
| `clientMutationId` | `String` | no | Echoed back unchanged, for clients that correlate mutations. |

## Payload

The payload answers under **`adminApiToken`** — the whole `AdminApiToken` type, not an `{ id }` stub.

| Field | Meaning after a revoke |
|-------|------------------------|
| `status` | `revoked`. |
| `revokedAt` | The moment of the revoke. |
| `revokedReason` | `revoked_by_admin` when an admin revoked it through this mutation. |
| `revokedByAdminId` | The admin who revoked it. |
| `message` | `"The API token has been revoked."` — select it for the confirmation. It is `null` on reads and lists. |

Every other field of the type still resolves and reads as it did before the revoke.

## Errors

| Condition | Result |
|-----------|--------|
| No token the caller may manage has this id | not-found entry in `errors[]`, `null` in `data` |
| Another admin's token, without `settings.api.tokens.manage_others` | permission entry in `errors[]`; over REST this is `403` |
| The token is already revoked | a conflict entry in `errors[]`; over REST this is `409` |
| The role lacks `settings.api.tokens.delete` | permission entry in `errors[]` |

Requires the `settings.api.tokens.delete` permission, plus `settings.api.tokens.manage_others` to revoke another admin's token.

## Related

- [List API Tokens](./list.md)
- [Get an API Token](./detail.md)
- [Revoke Every Session of an Admin User](/api/graphql-api/admin/settings/api-sessions/user-sessions-revoke) — the equivalent for login sessions
