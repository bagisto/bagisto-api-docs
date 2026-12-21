---
outline: false
examples:
  - id: get-customer-sessions
    title: List the Customer's Active Sessions
    description: Read every live session of the signed-in customer, with where each was last used from.
    query: |
      query CustomerSessions {
        customerSessions {
          id
          _id
          source
          name
          clientType
          ipAddress
          userAgent
          lastIpAddress
          lastUserAgent
          lastUsedAt
          lastChannel
          refreshExpiresAt
          expiresAt
          isCurrent
          createdAt
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "customerSessions": [
            {
              "id": "/api/shop/customer/sessions/41",
              "_id": 41,
              "source": "api",
              "name": "iPhone 15",
              "clientType": "mobile",
              "ipAddress": "203.0.113.5",
              "userAgent": "Shop/1.0",
              "lastIpAddress": "203.0.113.5",
              "lastUserAgent": "Shop/1.0",
              "lastUsedAt": "2026-10-23T10:00:00+00:00",
              "lastChannel": "graphql",
              "refreshExpiresAt": "2026-11-22T10:00:00+00:00",
              "expiresAt": "2027-01-21T10:00:00+00:00",
              "isCurrent": true,
              "createdAt": "2026-10-23T10:00:00+00:00"
            },
            {
              "id": "/api/shop/customer/sessions/38",
              "_id": 38,
              "source": "api",
              "name": "Pixel 8",
              "clientType": "mobile",
              "ipAddress": "198.51.100.17",
              "userAgent": "Shop/1.0",
              "lastIpAddress": "198.51.100.17",
              "lastUserAgent": "Shop/1.0",
              "lastUsedAt": "2026-10-21T18:42:00+00:00",
              "lastChannel": "rest",
              "refreshExpiresAt": "2026-11-20T18:42:00+00:00",
              "expiresAt": "2027-01-19T18:42:00+00:00",
              "isCurrent": false,
              "createdAt": "2026-10-20T09:15:00+00:00"
            }
          ]
        }
      }
    commonErrors:
      - error: UNAUTHENTICATED
        cause: Missing or invalid customer access token
        solution: Log in and send the access token as the bearer
      - error: access_token_expired
        cause: The access token has passed its lifetime
        solution: Refresh it with `refreshCustomerSession` and retry once

  - id: get-customer-sessions-minimal
    title: List Sessions for a Device Manager
    description: The smallest selection a "manage your devices" screen needs.
    query: |
      query CustomerSessions {
        customerSessions {
          _id
          name
          clientType
          lastUsedAt
          isCurrent
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "customerSessions": [
            {
              "_id": 41,
              "name": "iPhone 15",
              "clientType": "mobile",
              "lastUsedAt": "2026-10-23T10:00:00+00:00",
              "isCurrent": true
            },
            {
              "_id": -1843271,
              "name": null,
              "clientType": "web",
              "lastUsedAt": "2026-10-22T07:05:00+00:00",
              "isCurrent": false
            }
          ]
        }
      }
---

# List the Signed-in Customer's Active Sessions

## About

The `customerSessions` query returns every live session of the signed-in customer, with where each was last used from. It is what a "devices signed in" screen reads, and the list a customer revokes from.

App sessions come first, newest first, then the sessions of logins on the storefront site — where the store keeps its web sessions in the database. `isCurrent` marks the session of the access token that made the call.

**This is a plain list, not a connection.** Select the fields directly; there are no `edges`, no `pageInfo` and no pagination arguments.

## Authentication

This query needs the storefront key and a **customer access token** as the bearer:

```
Authorization: Bearer <accessToken>
X-STOREFRONT-KEY: <storefrontKey>
```

A storefront access token is short-lived. When a call is refused with `access_token_expired`, renew the pair with `refreshCustomerSession` and retry once — let only one refresh run at a time, because a refresh token works once and presenting a used one revokes the whole session. [Authentication](/api/graphql-api/authentication) carries the full rules.

An admin token is not a customer token: calling this query with one fails.

## Arguments

This query takes no arguments.

## Possible Returns

A list of `CustomerSession`.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier of the session, e.g. `/api/shop/customer/sessions/41`. |
| `_id` | `Int` | Numeric session ID. Negative for a storefront web session. |
| `source` | `String` | `api` for an app login, `web` for a login on the storefront site. |
| `name` | `String` | Device name the client sent at login, where it sent one. |
| `clientType` | `String` | The kind of client: `web`, `mobile`, `pos`, `desktop`, or `other` when none was sent. |
| `ipAddress` | `String` | Address the session was created from. |
| `userAgent` | `String` | User agent the session was created with. |
| `lastIpAddress` | `String` | Address the session was last used from. |
| `lastUserAgent` | `String` | User agent the session was last used with. |
| `lastUsedAt` | `String` | When the session was last used. |
| `lastChannel` | `String` | Which API surface it was last used on, `rest` or `graphql`. |
| `refreshExpiresAt` | `String` | When the refresh token stops working. |
| `expiresAt` | `String` | Absolute end of the session, however often it is refreshed. |
| `isCurrent` | `Boolean` | `true` for the session of the access token that made this call. |
| `createdAt` | `String` | When the session was created. |
| `message` | `String` | Only populated by the revoke mutation; `null` when reading the list. |

## Error Handling

### Unauthenticated Request

```json
{
  "errors": [
    {
      "message": "Authentication token is required. Please provide the token in the Authorization header as \"Bearer <token>\"",
      "path": ["customerSessions"]
    }
  ]
}
```

### Expired Access Token

```json
{
  "errors": [
    {
      "message": "The access token has expired. Refresh it to continue.",
      "extensions": { "code": "access_token_expired" },
      "path": ["customerSessions"]
    }
  ]
}
```

## Use Cases

- Build a "devices signed in" screen in a customer account
- Let a customer spot and revoke a session on a lost phone
- Show when and from where an account was last used
- Warn a customer before an absolute session lifetime ends

## Notes

- **A web session is listed only.** It carries a negative `_id` and cannot be revoked through this API; revoking is for app sessions.
- **Session limits are a store setting.** An admin sets the absolute session lifetime (1–365 days, 90 by default) and the maximum number of active sessions per customer; when the maximum is reached, the oldest session is ended.
- **Password changes may end other sessions**, where the store has *Revoke Sessions on Password Change* switched on.
- **Ended sessions are pruned.** Revoked or expired sessions are deleted after the store's retention window (1–365 days, 30 by default) and stop appearing here immediately.

## Related Resources

- [Revoke One of the Customer's Sessions](/api/graphql-api/shop/mutations/delete-customer-session) — end a single session from this list
- [Log Out of Every Session](/api/graphql-api/shop/mutations/delete-all-customer-sessions) — end them all at once
- [Customer Logout](/api/graphql-api/shop/mutations/customer-logout) — end just the current session
- [Verify Customer Bearer Token](/api/graphql-api/shop/mutations/customer-verify-token) — check whether the token in hand is still valid
- [Authentication](/api/graphql-api/authentication) — the token pair, its lifetimes and the refresh rules
