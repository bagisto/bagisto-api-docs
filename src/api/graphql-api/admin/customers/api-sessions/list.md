---
outline: false
examples:
  - id: gql
    title: List Every Active Storefront Customer Session
    description: Every live storefront login session of every customer, newest first, with where each was last used from.
    query: |
      query AdminCustomerApiSessions($first: Int, $after: String) {
        adminCustomerApiSessions(first: $first, after: $after) {
          edges {
            cursor
            node {
              id
              _id
              customerId
              customerName
              customerEmail
              channelId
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
              revokedAt
              revokedReason
              createdAt
            }
          }
          pageInfo {
            hasNextPage
            hasPreviousPage
            startCursor
            endCursor
          }
          totalCount
        }
      }
    variables: |
      {
        "first": 10
      }
    response: |
      {
        "data": {
          "adminCustomerApiSessions": {
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "id": "/api/admin/customers/api-sessions/41",
                  "_id": 41,
                  "customerId": 1529,
                  "customerName": "John Doe",
                  "customerEmail": "john.doe@example.com",
                  "channelId": 1,
                  "name": "Pixel 8",
                  "clientType": "mobile",
                  "ipAddress": "203.0.113.42",
                  "userAgent": "BagistoShop/1.4 (Android)",
                  "lastIpAddress": "203.0.113.57",
                  "lastUserAgent": "BagistoShop/1.4 (Android)",
                  "lastUsedAt": "2026-10-21T18:40:12+05:30",
                  "lastChannel": "graphql",
                  "refreshExpiresAt": "2026-11-20T09:15:00+05:30",
                  "expiresAt": "2027-01-19T09:15:00+05:30",
                  "revokedAt": null,
                  "revokedReason": null,
                  "createdAt": "2026-10-21T09:15:00+05:30"
                }
              }
            ],
            "pageInfo": {
              "hasNextPage": false,
              "hasPreviousPage": false,
              "startCursor": "MA==",
              "endCursor": "MA=="
            },
            "totalCount": 1
          }
        }
      }
  - id: one-customer
    title: One Customer's Sessions
    description: Pass customer_id for the single-customer view. Over REST this is a separate path; over GraphQL it is the same field with one more argument.
    query: |
      query AdminCustomerApiSessions($first: Int, $customer_id: Int, $client_type: String, $channel_id: Int) {
        adminCustomerApiSessions(
          first: $first
          customer_id: $customer_id
          client_type: $client_type
          channel_id: $channel_id
        ) {
          edges {
            node {
              _id
              customerId
              customerName
              name
              clientType
              channelId
              lastUsedAt
              lastIpAddress
              lastChannel
              expiresAt
            }
          }
          totalCount
        }
      }
    variables: |
      {
        "first": 10,
        "customer_id": 1529
      }
    response: |
      {
        "data": {
          "adminCustomerApiSessions": {
            "edges": [
              {
                "node": {
                  "_id": 41,
                  "customerId": 1529,
                  "customerName": "John Doe",
                  "name": "Pixel 8",
                  "clientType": "mobile",
                  "channelId": 1,
                  "lastUsedAt": "2026-10-21T18:40:12+05:30",
                  "lastIpAddress": "203.0.113.57",
                  "lastChannel": "graphql",
                  "expiresAt": "2027-01-19T09:15:00+05:30"
                }
              }
            ],
            "totalCount": 1
          }
        }
      }
---

# List Every Active Storefront Customer Session

Returns the live storefront login sessions of **every** customer, newest first, with where each was last used from. Pass `customer_id` to narrow it to one customer — there is no second query for that view.

New here? Read the [Customer API Sessions overview](./) for what a session records, why impersonation is gone, and what each field means.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `adminCustomerApiSessions` | QueryCollection | List customer storefront sessions with cursor pagination |

Over REST this field covers two paths — `GET /api/admin/customers/api-sessions` and `GET /api/admin/customers/{customer_id}/api-sessions`. Over GraphQL the second is the first with `customer_id` supplied.

## Arguments

All arguments are optional and combine in one query.

### Pagination

| Argument | Type | Description |
|----------|------|-------------|
| `first` | `Int` | Page size. Default `10`, maximum `50`; a value of `0` or less falls back to `10`. |
| `after` | `String` | The previous page's `pageInfo.endCursor`, sent with the same `first`. |

`last` and `before` are declared by the schema because every cursor connection declares them, but this collection ignores them — paginate forward with `first` and `after`.

### Filters

| Argument | Type | Match | Example |
|----------|------|-------|---------|
| `customer_id` | `Int` | Exact — the customer the session belongs to. | `1529` |
| `client_type` | `String` | Exact — `web`, `mobile`, `pos`, `desktop` or `other`. | `"mobile"` |
| `channel_id` | `Int` | Exact — the channel the session was created on. | `1` |

## Response fields

Every field of `AdminCustomerApiSession` resolves on a listing row. See the [overview](./#field-meanings) for what each one means.

`status` and `isCurrent` do **not** exist on this type, unlike on an admin session — selecting either is a validation error.

`message` is `null` here; it carries text only on a revoke.

## Errors

| Condition | Result |
|-----------|--------|
| The role lacks `customers.api_sessions` | HTTP `200`, a permission entry in `errors[]`, `null` in `data` |
| Called with no credential, or an expired or revoked one | HTTP `401` with a plain JSON body — see the [Authentication errors table](/api/graphql-api/admin/authentication#errors) |

An unknown `customer_id` is not an error over GraphQL — it answers an empty connection. Over REST the per-customer path answers `404`.

Requires the `customers.api_sessions` permission.

## Related

- [Revoke a Customer Session](./delete.md)
- [End Every Storefront Session of a Customer](./revoke-all.md)
- [Customers — Sessions and GDPR workflow](/api/workflows/admin/customers)
