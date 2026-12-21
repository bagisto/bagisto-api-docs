---
outline: false
examples:
  - id: delete-all-customer-sessions
    title: Log Out Everywhere
    description: End every session of the signed-in customer, this one included, and read how many were revoked.
    query: |
      mutation DeleteAllCustomerSession($input: deleteAllCustomerSessionInput!) {
        deleteAllCustomerSession(input: $input) {
          customerSession {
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
          "deleteAllCustomerSession": {
            "customerSession": {
              "success": true,
              "revoked": 3,
              "message": "You have been logged out of every session."
            }
          }
        }
      }
    commonErrors:
      - error: UNAUTHENTICATED
        cause: Missing or invalid customer access token
        solution: Log in and send the access token as the bearer
      - error: access_token_expired
        cause: The access token has passed its lifetime
        solution: Refresh it with `refreshCustomerSession` and retry once

  - id: delete-all-customer-sessions-device-token
    title: Log Out Everywhere with a Device Token
    description: The same call carrying the push-notification device token, for clients that register one.
    query: |
      mutation DeleteAllCustomerSession($input: deleteAllCustomerSessionInput!) {
        deleteAllCustomerSession(input: $input) {
          customerSession {
            success
            revoked
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "deviceToken": "fcm-device-token-abc123"
        }
      }
    response: |
      {
        "data": {
          "deleteAllCustomerSession": {
            "customerSession": {
              "success": true,
              "revoked": 3,
              "message": "You have been logged out of every session."
            }
          }
        }
      }
---

# Log Out of Every Session

## About

The `deleteAllCustomerSession` mutation ends **every** session of the signed-in customer, on every device, this one included. Their access and refresh tokens stop working at once, and the answer says how many sessions were revoked.

This is the call behind "sign out everywhere" — the thing a customer does after a password change, or after seeing a session they do not recognise on a device list. To end only the session in hand, use [`deleteCurrentCustomerSession`](/api/graphql-api/shop/mutations/customer-logout); to end one named session, use [`deleteCustomerSession`](/api/graphql-api/shop/mutations/delete-customer-session).

## Authentication

This mutation needs the storefront key and a **customer access token** as the bearer:

```
Authorization: Bearer <accessToken>
X-STOREFRONT-KEY: <storefrontKey>
```

The token used to make the call is revoked along with the rest, so the client must discard both tokens afterwards and log in again. See [Authentication](/api/graphql-api/authentication).

## Arguments

Every argument is a field of `deleteAllCustomerSessionInput`, passed under `input`.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `deviceToken` | `String` | No | Device token to unregister, for stores running the Bagisto Push Notification package. Declared for parity with `deleteCurrentCustomerSession`; **the logout-all processor does not read it** — every session goes regardless. |
| `clientMutationId` | `String` | No | Echoed back unchanged, for clients that correlate mutations. |

## Possible Returns

The payload answers under **`customerSession`**, of type `deleteAllCustomerSessionPayloadData` — note that this is a small result type, not the `CustomerSession` the revoke mutation returns.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier of the logout-all result. |
| `success` | `Boolean` | `true` once every session has been ended. |
| `revoked` | `Int` | How many sessions were revoked, the caller's own included. |
| `message` | `String` | `You have been logged out of every session.` |

## Error Handling

### Unauthenticated Request

```json
{
  "errors": [
    {
      "message": "Authentication token is required. Please provide the token in the Authorization header as \"Bearer <token>\"",
      "path": ["deleteAllCustomerSession"]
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
      "path": ["deleteAllCustomerSession"]
    }
  ]
}
```

## Use Cases

- Offer "sign out of all devices" in a customer account
- Clear every session after a suspected account compromise
- Reset a customer's sessions after they change their password from a client that does not do it automatically

## Notes

- **The caller is signed out too.** Discard the access and refresh tokens the client holds; they are revoked by this call.
- **Only app sessions are counted.** `revoked` counts the API sessions that were ended; storefront web sessions are listed by `customerSessions` but are not managed here.
- **The store may do this for you.** Where *Revoke Sessions on Password Change* is switched on, changing the password already ends the customer's other sessions.
- **Different payload type.** `deleteCustomerSession` answers with the whole `CustomerSession`; this one answers with `success`, `revoked` and `message` only — selecting a `CustomerSession` field here is a schema error.

## Related Resources

- [Revoke One of the Customer's Sessions](/api/graphql-api/shop/mutations/delete-customer-session) — end a single session
- [List the Signed-in Customer's Active Sessions](/api/graphql-api/shop/queries/get-customer-sessions) — see what will be ended
- [Customer Logout](/api/graphql-api/shop/mutations/customer-logout) — end only the current session
- [Authentication](/api/graphql-api/authentication) — the token pair and its lifetimes
