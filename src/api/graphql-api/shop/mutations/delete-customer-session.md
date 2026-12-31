---
outline: false
examples:
  - id: delete-customer-session
    title: Revoke Another Device's Session
    description: End one live session of the signed-in customer — for example on a lost phone.
    query: |
      mutation DeleteCustomerSession($input: deleteCustomerSessionInput!) {
        deleteCustomerSession(input: $input) {
          customerSession {
            _id
            name
            clientType
            isCurrent
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "id": "/api/shop/customer/sessions/38"
        }
      }
    response: |
      {
        "data": {
          "deleteCustomerSession": {
            "customerSession": {
              "_id": 38,
              "name": "Pixel 8",
              "clientType": "mobile",
              "isCurrent": false,
              "message": "The session has been revoked."
            }
          }
        }
      }
    commonErrors:
      - error: Session not found
        cause: No live session of the signed-in customer has this ID
        solution: Take the ID from `customerSessions`; a revoked or expired session cannot be revoked again
      - error: You are not authorized to access this resource.
        cause: The record belongs to another customer
        solution: Use an id from this customer's own list
      - error: UNAUTHENTICATED
        cause: Missing or invalid customer access token
        solution: Log in and send the access token as the bearer
      - error: access_token_expired
        cause: The access token has passed its lifetime
        solution: Refresh it with `refreshCustomerSession` and retry once
---

# Revoke One of the Customer's Sessions

## About

The `deleteCustomerSession` mutation ends **one** live session of the signed-in customer — the call behind a "sign out this device" button on a device-management screen. The session's access and refresh tokens stop working at once.

Revoking the **current** session logs this client out, which is the same outcome as [`deleteCurrentCustomerSession`](/api/graphql-api/shop/mutations/customer-logout).

Unlike the REST counterpart, which answers `204 No Content`, this mutation answers with the session it ended, so a client can confirm which device went.

## Authentication

This mutation needs the storefront key and a **customer access token** as the bearer:

```
Authorization: Bearer <accessToken>
X-STOREFRONT-KEY: <storefrontKey>
```

A customer can only revoke their own sessions; an ID belonging to anybody else answers not found rather than forbidden, which keeps session IDs from being probed. See [Authentication](/api/graphql-api/authentication).

## Arguments

Every argument is a field of `deleteCustomerSessionInput`, passed under `input`.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `ID!` | ✅ Yes | Identifier of the session to end — the IRI form `/api/shop/customer/sessions/38`, as [`customerSessions`](/api/graphql-api/shop/queries/get-customer-sessions) returns it. |
| `clientMutationId` | `String` | No | Echoed back unchanged, for clients that correlate mutations. |

## Possible Returns

The payload answers under **`customerSession`**, the full `CustomerSession` type — the same shape `customerSessions` returns, with `message` filled in.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier of the ended session. |
| `_id` | `Int` | Numeric session ID. |
| `source` | `String` | `api` for an app login, `web` for a login on the storefront site. |
| `name` | `String` | Device name the client sent at login. |
| `clientType` | `String` | The kind of client: `web`, `mobile`, `pos`, `desktop` or `other`. |
| `ipAddress` | `String` | Address the session was created from. |
| `userAgent` | `String` | User agent the session was created with. |
| `lastIpAddress` | `String` | Address the session was last used from. |
| `lastUserAgent` | `String` | User agent the session was last used with. |
| `lastUsedAt` | `String` | When the session was last used. |
| `lastChannel` | `String` | Which API surface it was last used on, `rest` or `graphql`. |
| `refreshExpiresAt` | `String` | When the refresh token would have stopped working. |
| `expiresAt` | `String` | Absolute end the session would have reached. |
| `isCurrent` | `Boolean` | `true` when the session revoked is the caller's own. |
| `createdAt` | `String` | When the session was created. |
| `message` | `String` | `The session has been revoked.` |

## Error Handling

### Session Not Found

```json
{
  "errors": [
    {
      "message": "Session not found.",
      "path": ["deleteCustomerSession"]
    }
  ]
}
```

### Unauthenticated Request

```json
{
  "errors": [
    {
      "message": "Authentication token is required. Please provide the token in the Authorization header as \"Bearer <token>\"",
      "path": ["deleteCustomerSession"]
    }
  ]
}
```

## Use Cases

- Sign out a lost or stolen device from the customer's account screen
- Drop a session a customer does not recognise
- End the current session by its own ID, from a list screen

## Notes

- **A storefront web session cannot be revoked here.** Those sessions are listed with a negative `_id` and are read-only through this API.
- **Already revoked is not found.** The lookup covers live sessions only, so repeating the call answers *Session not found*.
- **Revoking is recorded.** The store keeps an audit entry naming the customer as the reason the session ended, and the session is pruned after the store's retention window.

## Related Resources

- [List the Signed-in Customer's Active Sessions](/api/graphql-api/shop/queries/get-customer-sessions) — where the ID comes from
- [Log Out of Every Session](/api/graphql-api/shop/mutations/delete-all-customer-sessions) — end them all at once
- [Customer Logout](/api/graphql-api/shop/mutations/customer-logout) — end only the current session
- [Authentication](/api/graphql-api/authentication) — the token pair and its lifetimes
