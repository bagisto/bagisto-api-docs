---
outline: false
examples:
  - id: gql
    title: Revoke a Customer Session
    description: Ends one live storefront session of a customer. The payload is the ended session, so the revoke trail comes back in the same round trip.
    query: |
      mutation DeleteAdminCustomerApiSession($input: deleteAdminCustomerApiSessionInput!) {
        deleteAdminCustomerApiSession(input: $input) {
          adminCustomerApiSession {
            id
            _id
            customerId
            customerName
            customerEmail
            name
            clientType
            lastUsedAt
            lastIpAddress
            revokedAt
            revokedReason
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "id": "/api/admin/customers/api-sessions/41"
        }
      }
    response: |
      {
        "data": {
          "deleteAdminCustomerApiSession": {
            "adminCustomerApiSession": {
              "id": "/api/admin/customers/api-sessions/41",
              "_id": 41,
              "customerId": 1529,
              "customerName": "John Doe",
              "customerEmail": "john.doe@example.com",
              "name": "Pixel 8",
              "clientType": "mobile",
              "lastUsedAt": "2026-10-21T18:40:12+05:30",
              "lastIpAddress": "203.0.113.57",
              "revokedAt": "2026-10-22T11:02:35+05:30",
              "revokedReason": "revoked_by_admin",
              "message": "The session has been revoked."
            }
          }
        }
      }
---

# Revoke a Customer Session

Ends **one** live storefront session of a customer. That session's access token is refused on the next request and its refresh token no longer exchanges, so the device holding it has to sign in again. The customer's other sessions are left alone.

Use it when a customer reports one device lost or stolen. To end everything they have open, use [End Every Storefront Session of a Customer](./revoke-all.md).

New here? Read the [Customer API Sessions overview](./) for what a session records and why impersonation is gone.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `deleteAdminCustomerApiSession(input:)` | Mutation | End one storefront customer session |

## Input

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | `ID!` | yes | The session's IRI — `/api/admin/customers/api-sessions/{id}` — or a bare numeric session id. The server reads the trailing segment either way. |
| `clientMutationId` | `String` | no | Echoed back unchanged. |

Discover valid ids with [`adminCustomerApiSessions`](./list.md). The id names a **session**, not a customer; to end a customer's sessions by customer id, use [`revokeSessionsAdminCustomer`](./revoke-all.md).

## Payload

The payload answers under **`adminCustomerApiSession`** — the whole `AdminCustomerApiSession` type, the ended session as it stands after the revoke.

| Field | Meaning after a revoke |
|-------|------------------------|
| `revokedAt` | The moment the session ended. |
| `revokedReason` | `revoked_by_admin`. |
| `message` | `"The session has been revoked."` — select it for the confirmation. It is `null` on a read or a list. |

Every other field of the type still resolves and reads as it did before — see the [field reference](./#field-meanings). There is no `status` or `isCurrent` on this type.

## Errors

| Condition | Result |
|-----------|--------|
| No session has this id, or it is not live | not-found entry in `errors[]`, `null` in `data`; over REST this is `404` |
| The role lacks `customers.api_sessions.delete` | permission entry in `errors[]` |

Revoking an already-revoked session is the not-found case — the processor only accepts a session that is still active.

Requires the `customers.api_sessions.delete` permission.

## Related

- [List Every Active Storefront Customer Session](./list.md)
- [End Every Storefront Session of a Customer](./revoke-all.md)
- [Customers — Sessions and GDPR workflow](/api/workflows/admin/customers)
