---
outline: false
examples:
  - id: gql
    title: Revoke Every Session of an Admin User
    description: Ends every live login session of one admin user. The payload answers under adminSettingsUser — the user record, with the count in message.
    query: |
      mutation RevokeSessionsAdminSettingsUser($input: revokeSessionsAdminSettingsUserInput!) {
        revokeSessionsAdminSettingsUser(input: $input) {
          adminSettingsUser {
            id
            _id
            name
            email
            roleId
            roleName
            status
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "id": "/api/admin/settings/users/5"
        }
      }
    response: |
      {
        "data": {
          "revokeSessionsAdminSettingsUser": {
            "adminSettingsUser": {
              "id": "/api/admin/settings/users/5",
              "_id": 5,
              "name": "Example Admin",
              "email": "example.admin@example.com",
              "roleId": 2,
              "roleName": "Sales",
              "status": 1,
              "message": "Sessions revoked: 3."
            }
          }
        }
      }
---

# Revoke Every Session of an Admin User

Ends **every** live login session of one admin user at once. Each session's access token is refused on the next request and its refresh token no longer exchanges, so the person has to sign in again on every device. This is the answer to a lost laptop or a suspected compromise of a colleague's account.

It does not touch that admin's [API tokens](/api/graphql-api/admin/settings/api-tokens/) — an integration authenticating with a token keeps working. Revoke those separately with [`deleteAdminApiToken`](/api/graphql-api/admin/settings/api-tokens/delete).

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `revokeSessionsAdminSettingsUser(input:)` | Mutation | End every login session of an admin user |

## Input

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | `ID!` | yes | The **admin user** — their IRI, `/api/admin/settings/users/{id}`, or a bare numeric id. The server reads the trailing segment either way. |
| `_id` | `String` | no | A second identifier field the input declares. It exists because the input DTO is shared with the session-revoke operations; `id` is the field to send. |
| `clientMutationId` | `String` | no | Echoed back unchanged. |

::: warning The id is the admin, not a session
The schema describes this input's identifier as *"Resource IRI (e.g. `/api/admin/auth/sessions/12`) or numeric id"*, because the same DTO backs [Revoke One of My Sessions](/api/graphql-api/admin/profile/session-revoke). On **this** mutation the id names the **admin user** whose sessions are to end. Sending a session id here revokes the sessions of whichever admin happens to carry that number as a user id.
:::

## Payload

The payload answers under **`adminSettingsUser`**, not under a session key, and the value is the whole `AdminSettingsUser` type — the same shape [Get an Admin User](/api/graphql-api/admin/settings/users/detail) returns.

| Field | Meaning |
|-------|---------|
| `message` | `"Sessions revoked: :count."` with the number of sessions ended — the **only** place the count appears. There is no `revoked` field on this payload. |
| everything else | The admin user's own record, re-read after the revoke: `id`, `_id`, `name`, `email`, `roleId`, `roleName`, `status`, `image`, `imageUrl`, `createdAt`, `updatedAt`. |

Revoking an admin with no live sessions is not an error — it answers `"Sessions revoked: 0."`.

## Errors

| Condition | Result |
|-----------|--------|
| No admin user has this id | not-found entry in `errors[]`, `null` in `data` |
| The role lacks `settings.api.sessions.delete` | permission entry in `errors[]` |

Requires the `settings.api.sessions.delete` permission.

## Related

- [List Another Admin User's Active Sessions](./user-sessions.md) — see what you are about to end
- [List Every Active Admin API Session](./list.md)
- [Revoke One of My Sessions](/api/graphql-api/admin/profile/session-revoke) — for the caller's own
