---
outline: false
examples:
  - id: gql
    title: End Every Storefront Session of a Customer
    description: Ends every live storefront session of one customer and reports how many were ended. The payload answers under adminCustomer.
    query: |
      mutation RevokeSessionsAdminCustomer($input: revokeSessionsAdminCustomerInput!) {
        revokeSessionsAdminCustomer(input: $input) {
          adminCustomer {
            customerId
            revoked
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "customerId": 1529
        }
      }
    response: |
      {
        "data": {
          "revokeSessionsAdminCustomer": {
            "adminCustomer": {
              "customerId": 1529,
              "revoked": 3,
              "message": "Sessions revoked: 3."
            }
          }
        }
      }
---

# End Every Storefront Session of a Customer

Ends **every** live storefront session of one customer at once. Each session's access token is refused on the next request and its refresh token no longer exchanges, so the customer is signed out on every device and has to log in again.

This is the right answer to a reported account compromise. For a single device, use [Revoke a Customer Session](./delete.md).

New here? Read the [Customer API Sessions overview](./) for what a session records and why impersonation is gone.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `revokeSessionsAdminCustomer(input:)` | Mutation | End every storefront session of a customer |

## Input

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `customerId` | `Int` | yes in practice | The customer whose sessions to end — a **numeric** customer id, not an IRI. Over REST it comes from the path instead. |
| `clientMutationId` | `String` | no | Echoed back unchanged. |

`customerId` is `Int` rather than `Int!` in the schema because the same input backs the REST operation, where the id travels in the path. Over GraphQL there is nowhere else for it to come from: omitting it resolves to customer `0`, which answers not-found.

Note the casing. This input takes **`customerId`**, camelCase, while the list query's filter is `customer_id`, snake_case — mutation inputs are camelCase and query filter arguments mirror the REST query parameters.

## Payload

The payload answers under **`adminCustomer`** — matching the mutation's resource suffix, not the session it acts on. Its type is `revokeSessionsAdminCustomerPayloadData`, an action result with four fields and nothing else: selecting session fields such as `clientType` or `lastUsedAt` on it is a validation error.

| Field | Type | Meaning |
|-------|------|---------|
| `customerId` | `Int` | The customer whose sessions were ended. |
| `revoked` | `Int` | How many sessions were ended. |
| `message` | `String` | `"Sessions revoked: :count."` with the same number. |
| `id` | `ID!` | The payload's Relay node id, built from the customer's id. The result is exposed only as a `DELETE` on a collection path, so this is a generated IRI that addresses nothing — see [Identifiers](/api/graphql-api/identifiers#when-id-is-not-an-address-you-can-fetch). |

Ending the sessions of a customer who has none is not an error — it answers `revoked: 0` and `"Sessions revoked: 0."`.

## Errors

| Condition | Result |
|-----------|--------|
| No customer has this `customerId`, or it was omitted | not-found entry in `errors[]`, `null` in `data` |
| The role lacks `customers.api_sessions.delete` | permission entry in `errors[]` |

Requires the `customers.api_sessions.delete` permission.

## Related

- [List Every Active Storefront Customer Session](./list.md) — see what you are about to end
- [Revoke a Customer Session](./delete.md)
- [Customers — Sessions and GDPR workflow](/api/workflows/admin/customers)
