---
outline: false
examples:
  - id: gql
    title: Log Out of the Current Session
    description: Revokes the session the access token belongs to. The input carries nothing — the session is read from the credential, so send an empty object.
    query: |
      mutation DeleteCurrentAdminApiSession($input: deleteCurrentAdminApiSessionInput!) {
        deleteCurrentAdminApiSession(input: $input) {
          adminApiSession {
            success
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
          "deleteCurrentAdminApiSession": {
            "adminApiSession": {
              "success": true,
              "message": "You have been logged out."
            }
          }
        }
      }
---

# Log Out of the Current Session

Revokes the login session the request's access token belongs to. That access token and its refresh token both stop working at once, so this is a real logout and not just a client-side token discard.

Every other session of the same admin is left alone — another device stays signed in. To end all of them, use [Log Out of Every Session](./logout-all.md).

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `deleteCurrentAdminApiSession(input:)` | Mutation | Revoke the session the caller is using |

## Input

`deleteCurrentAdminApiSessionInput` declares no fields other than `clientMutationId` — there is nothing to identify, because the session comes from the credential in the `Authorization` header.

```json
{ "input": {} }
```

The `input` argument is still required (`deleteCurrentAdminApiSessionInput!`), so send the empty object rather than omitting it.

## Payload

The payload answers under **`adminApiSession`**, and its type is not a session — it is `deleteCurrentAdminApiSessionPayloadData`, an action result with three fields and nothing else. Selecting `_id`, `name` or any other session field on it is a validation error.

| Field | Type | Meaning |
|-------|------|---------|
| `success` | `Boolean` | `true` once the session is revoked. |
| `message` | `String` | `"You have been logged out."` |
| `id` | `ID!` | The payload's Relay node id, built from the session's id. The result has no single-record route, so this is a generated IRI that addresses nothing — see [Identifiers](/api/graphql-api/identifiers#when-id-is-not-an-address-you-can-fetch). |

There is no `revoked` count here; only [Log Out of Every Session](./logout-all.md) carries one.

## Permission

No role permission is required.

It does, though, need a **login session access token**. Called with an API token it is refused with `403` and `access_token_required` — an API token has no session to end, and is revoked instead with [`deleteAdminApiToken`](/api/graphql-api/admin/settings/api-tokens/delete).

## Errors

| Status | Condition | Result |
|---|-----------|--------|
| `403` | Called with an API token | plain JSON body with `access_token_required` |
| `401` | The access token is missing or invalid, its session was already revoked (`unauthenticated`), or it expired (`access_token_expired`) | plain JSON body — see the [Authentication errors table](/api/graphql-api/admin/authentication#errors) |

Logging out twice with the same token is the `401` case, not a success: the second call has no live session to authenticate.

## Related

- [Log Out of Every Session](./logout-all.md)
- [Revoke One of My Sessions](./session-revoke.md)
- [Admin Authentication](/api/graphql-api/admin/authentication)
