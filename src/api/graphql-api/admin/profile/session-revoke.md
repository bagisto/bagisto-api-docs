---
outline: false
examples:
  - id: gql
    title: Revoke One of My Sessions
    description: Ends one of the signed-in admin's own login sessions — a lost phone, say. The payload is the whole revoked session.
    query: |
      mutation DeleteAdminSession($input: deleteAdminSessionInput!) {
        deleteAdminSession(input: $input) {
          adminSession {
            id
            _id
            name
            clientType
            status
            isCurrent
            lastUsedAt
            lastIpAddress
            lastChannel
            revokedAt
            revokedReason
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "id": "/api/admin/auth/sessions/12"
        }
      }
    response: |
      {
        "data": {
          "deleteAdminSession": {
            "adminSession": {
              "id": "/api/admin/auth/sessions/12",
              "_id": 12,
              "name": "iPhone",
              "clientType": "mobile",
              "status": "revoked",
              "isCurrent": false,
              "lastUsedAt": "2026-10-21T10:05:00+05:30",
              "lastIpAddress": "203.0.113.11",
              "lastChannel": "rest",
              "revokedAt": "2026-10-22T09:12:44+05:30",
              "revokedReason": "revoked_by_admin",
              "message": "The session has been revoked."
            }
          }
        }
      }
---

# Revoke One of My Sessions

Ends one of the **signed-in admin's own** login sessions. Its access token is refused on the next request and its refresh token no longer exchanges, so whatever device held it has to sign in again. This is the "I left my phone on a train" operation.

List the caller's sessions first with [`adminSessions`](/api/graphql-api/admin/authentication#logging-out-and-managing-sessions) — `isCurrent` marks the one making the request, and `name`, `clientType` and `lastIpAddress` are how you tell the devices apart.

Revoking the **current** session logs the caller out, exactly as [Log Out of the Current Session](./logout.md) does. To end everything in one call, use [Log Out of Every Session](./logout-all.md).

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `deleteAdminSession(input:)` | Mutation | Revoke one of the caller's own sessions |

## Input

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | `ID!` | yes | The session's IRI — `/api/admin/auth/sessions/{id}` — or a bare numeric session id. The server reads the trailing segment either way. |
| `clientMutationId` | `String` | no | Echoed back unchanged. |

The id must be a **live session of the caller**. Another admin's session id answers not-found, whatever permissions the caller holds — this operation has no cross-user reach at all. Ending somebody else's sessions is [`revokeSessionsAdminSettingsUser`](/api/graphql-api/admin/settings/api-sessions/user-sessions-revoke).

## Payload

The payload answers under **`adminSession`** — the whole `AdminSession` type, a snapshot of the session as it stands after the revoke.

| Field | Meaning after a revoke |
|-------|------------------------|
| `status` | `revoked`. |
| `revokedAt` | The moment of the revoke. |
| `revokedReason` | `revoked_by_admin`. |
| `message` | `"The session has been revoked."` — select it for the confirmation. It is `null` on a read or a list. |

Every other field of the type still resolves — see the [API Sessions field reference](/api/graphql-api/admin/settings/api-sessions/#field-meanings).

## Permission

No role permission is required: a session belongs to the person holding it.

It does, though, need a **login session access token**. Called with an API token it is refused with `403` and `access_token_required` — an integration has no sessions to revoke.

## Errors

| Status | Condition | Result |
|---|-----------|--------|
| `200` | No session has this id | not-found entry in `errors[]`, `null` in `data`; over REST this is `404` |
| `200` | The id belongs to another admin | permission entry in `errors[]`, `null` in `data`; over REST this is `403` |
| `403` | Called with an API token | plain JSON body with `access_token_required` |
| `401` | No credential, or an expired or revoked one | plain JSON body — see the [Authentication errors table](/api/graphql-api/admin/authentication#errors) |

## Related

- [Log Out of the Current Session](./logout.md)
- [Log Out of Every Session](./logout-all.md)
- [Get Admin Profile](./get-profile.md)
