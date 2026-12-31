---
outline: false
examples:
  - id: admin-transaction-detail-gql
    title: Get a Transaction by ID
    description: A single payment transaction — every column, the raw gateway data blob, and a slim summary of the linked order. data and order are opaque JSON; query them bare.
    query: |
      query AdminTransaction($id: ID!) {
        adminTransaction(id: $id) {
          id
          _id
          transactionId
          invoiceId
          orderId
          orderIncrementId
          amount
          formattedAmount
          status
          type
          paymentMethod
          paymentTitle
          data
          order
          createdAt
          updatedAt
        }
      }
    variables: |
      {
        "id": "/api/admin/transactions/4"
      }
    response: |
      {
        "data": {
          "adminTransaction": {
            "id": "/api/admin/transactions/4",
            "_id": 4,
            "transactionId": "pi_3PqXyz9aBcD",
            "invoiceId": 12,
            "orderId": 8,
            "orderIncrementId": "00000000008",
            "amount": 99.99,
            "formattedAmount": "$99.99",
            "status": "paid",
            "type": "capture",
            "paymentMethod": "cashondelivery",
            "paymentTitle": "Cash On Delivery",
            "data": { "gateway": "offline", "captured": true },
            "order": {
              "id": 8,
              "incrementId": "00000000008",
              "status": "processing",
              "customerName": "John Doe",
              "customerEmail": "john.doe@example.com",
              "grandTotal": 99.99,
              "orderCurrencyCode": "USD"
            },
            "createdAt": "2026-05-20 12:35:00",
            "updatedAt": "2026-05-20 12:35:00"
          }
        }
      }
---

# Get a Transaction by ID

GraphQL counterpart of `GET /api/admin/transactions/{id}`. Returns a single payment transaction — every column, the raw gateway `data` blob, and a slim summary of the linked `order`. It is the view behind a row on the admin **Sales → Transactions** grid.

The same field set resolves here as on a [listing row](./list.md), so this query exists for fetching one known transaction rather than for fetching more of it.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `adminTransaction(id: ID!)` | Query | Fetch one payment transaction |

## Arguments

| Argument | Type | Required | Notes |
|----------|------|----------|-------|
| `id` | `ID!` | yes | The resource IRI — `/api/admin/transactions/{id}`. A bare numeric id is also accepted; the server reads the trailing segment either way. |

Discover valid ids with [`adminTransactions`](./list.md).

## Permission

`sales.transactions.view`

### Data and order are returned whole

`data` (the gateway payload) and `order` (the order summary) are `Iterable` — opaque JSON. **Query them bare, without a sub-selection** (`data` / `order`, not `order { … }`); a sub-selection on a scalar is a validation error. The whole object comes back either way.

## Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | Resource IRI of the transaction (`/api/admin/transactions/{id}`). |
| `_id` | `Int` | Transaction row id. |
| `transactionId` | `String` | Gateway transaction id. |
| `invoiceId` | `Int` | The invoice this transaction paid, if any. |
| `orderId` / `orderIncrementId` | `Int` / `String` | Parent order id and human-facing number. |
| `amount` / `formattedAmount` | `Float` / `String` | Transaction amount, raw and formatted. |
| `status` | `String` | Transaction status — e.g. `paid`, `pending`. |
| `type` | `String` | Transaction type — e.g. `capture`. |
| `paymentMethod` / `paymentTitle` | `String` | Payment method code and its human-readable title. |
| `data` | `Iterable` | The verbatim gateway response payload — query bare; shape varies by gateway; may be `null`. |
| `order` | `Iterable` | Slim order summary (query bare) — `id`, `incrementId`, `status`, `customerName`, `customerEmail`, `grandTotal`, `orderCurrencyCode`. |
| `createdAt` / `updatedAt` | `String` | Timestamps. |

`amount` is a `Float` on this type. Totals are not uniformly typed across the admin schema — `AdminOrder.subTotal`, for instance, is a `String` — so read each type's own declaration rather than assuming by field name.

## Errors

| Condition | Result |
|-----------|--------|
| No transaction has this id | not-found entry in `errors[]`, `null` in `data`; over REST this is `404` |
| The role lacks `sales.transactions.view` | permission entry in `errors[]`; over REST this is `403` |

## Related

- [List Transactions (Datagrid)](./list.md)
- [Create Transaction](./create.md)
- [REST: List Order Transactions](/api/rest-api/admin/sales/transactions/list) — the REST pages carry the full argument table
