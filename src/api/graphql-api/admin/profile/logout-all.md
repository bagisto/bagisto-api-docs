---
outline: false
examples:
  - id: gql
    title: Log Out of Every Session
    description: Revokes every login session of the signed-in admin, the current one included, and reports how many were ended.
    query: |
      mutation DeleteAllAdminApiSession($input: deleteAllAdminApiSessionInput!) {
        deleteAllAdminApiSession(input: $input) {
          adminApiSession {
            success
            revoked
            message
          }
        }
      }
    variables: |
      {
        "input": {}
      }
    response: |
      {
        "data": {
          "deleteAllAdminApiSession": {
            "adminApiSession": {
              "success": true,
              "revoked": 4,
              "message": "You have been logged out of every session."
            }
          }
        }
      }
---

# Log Out of Every Session

Revokes **every** login session of the signed-in admin — the one making the request included. Every access token and refresh token of that admin stops working at once, so every browser, phone and desktop client has to sign in again.

This is the operation to call after a credential scare. For a single device, use [Revoke One of My Sessions](./session-revoke.md); to log out only here, [Log Out of the Current Session](./logout.md).

The admin's [API tokens](/api/graphql-api/admin/settings/api-tokens/) are not touched — an integration authenticating with a token keeps working. Revoke those separately, or change the password with *Revoke API Tokens on Password Change* on, which does both.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `deleteAllAdminApiSession(input:)` | Mutation | Revoke every session of the caller |

## Input

`deleteAllAdminApiSessionInput` declares no fields other than `clientMutationId` — the admin comes from the credential in the `Authorization` header.

```json
{ "input": {} }
```

The `input` argument is still required (`deleteAllAdminApiSessionInput!`), so send the empty object rather than omitting it.

## Payload

The payload answers under **`adminApiSession`**, and its type is not a session — it is `deleteAllAdminApiSessionPayloadData`, an action result with four fields and nothing else. Selecting `_id`, `name` or any other session field on it is a validation error.

| Field | Type | Meaning |
|-------|------|---------|
| `success` | `Boolean` | `true` once the sessions are revoked. |
| `revoked` | `Int` | How many sessions were ended, the current one counted. |
| `message` | `String` | `"You have been logged out of every session."` |
| `id` | `ID!` | The payload's Relay node id, built from the calling session's id. The result has no single-record route, so this is a generated IRI that addresses nothing — see [Identifiers](/api/graphql-api/identifiers#when-id-is-not-an-address-you-can-fetch). |

Each ended session records `revokedReason: "logout_all"`, which is how the [session lists](/api/graphql-api/admin/settings/api-sessions/#why-a-session-ended) later explain the logout.

## Permission

No role permission is required.

It does, though, need a **login session access token**. Called with an API token it is refused with `403` and `access_token_required`.

## Errors

| Status | Condition | Result |
|---|-----------|--------|
| `403` | Called with an API token | plain JSON body with `access_token_required` |
| `401` | The access token is missing, invalid, already revoked or expired | plain JSON body — see the [Authentication errors table](/api/graphql-api/admin/authentication#errors) |

## Related

- [Log Out of the Current Session](./logout.md)
- [Revoke One of My Sessions](./session-revoke.md)
- [Admin Authentication](/api/graphql-api/admin/authentication)
