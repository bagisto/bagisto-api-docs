---
outline: false
examples:
  - id: gql
    title: List the Orders a Return Can Be Opened For
    description: The order picker of the admin RMA create form — orders still eligible for a return, newest first.
    query: |
      query AdminReturnableOrders($first: Int, $after: String) {
        adminReturnableOrders(first: $first, after: $after) {
          edges {
            cursor
            node {
              _id
              incrementId
              status
              customerName
              isGuest
              grandTotal
              formattedGrandTotal
              orderCurrencyCode
              methodTitle
              totalQtyOrdered
              totalRmaQty
              returnableQty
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
          "adminReturnableOrders": {
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "_id": 45,
                  "incrementId": "000000045",
                  "status": "completed",
                  "customerName": "Jane Doe",
                  "isGuest": false,
                  "grandTotal": 120,
                  "formattedGrandTotal": "$120.00",
                  "orderCurrencyCode": "USD",
                  "methodTitle": "Cash On Delivery",
                  "totalQtyOrdered": 2,
                  "totalRmaQty": 0,
                  "returnableQty": 2,
                  "createdAt": "2026-07-18T09:00:00+00:00"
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
  - id: filtered
    title: Filtered + Sorted
    description: Narrow by customer name and grand total and sort by newest first. Filters combine with logical AND.
    query: |
      query AdminReturnableOrders(
        $first: Int
        $increment_id: String
        $customer_name: String
        $status: String
        $grand_total_from: Float
        $sort: String
        $order: String
      ) {
        adminReturnableOrders(
          first: $first
          increment_id: $increment_id
          customer_name: $customer_name
          status: $status
          grand_total_from: $grand_total_from
          sort: $sort
          order: $order
        ) {
          edges {
            node {
              _id
              incrementId
              status
              customerName
              formattedGrandTotal
              returnableQty
              createdAt
            }
          }
          totalCount
        }
      }
    variables: |
      {
        "first": 10,
        "customer_name": "Jane",
        "status": "completed",
        "grand_total_from": 100,
        "sort": "created_at",
        "order": "desc"
      }
    response: |
      {
        "data": {
          "adminReturnableOrders": {
            "edges": [
              {
                "node": {
                  "_id": 45,
                  "incrementId": "000000045",
                  "status": "completed",
                  "customerName": "Jane Doe",
                  "formattedGrandTotal": "$120.00",
                  "returnableQty": 2,
                  "createdAt": "2026-07-18T09:00:00+00:00"
                }
              }
            ],
            "totalCount": 1
          }
        }
      }
---

# List the Orders a Return Can Be Opened For (GraphQL)

Returns the orders a return can still be opened against — the order picker of the admin RMA create form. An order appears here when it is **not** canceled, closed, fraud or pending payment **and** still holds at least one item inside its return window with quantity not yet put on a return.

Use it as the first step of creating a return: pick an order here, read its items with [`adminReturnableItems`](./list-returnable-items.md) for the per-item quantity caps, then call [`createAdminReturn`](../mutations/create-return.md).

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `adminReturnableOrders` | QueryCollection | List orders eligible for a return, with cursor pagination |

## Arguments

All arguments are optional and combine in one query.

### Pagination

| Argument | Type | Description |
|----------|------|-------------|
| `first` | `Int` | Page size. Default `10`, maximum `50`; a value of `0` or less falls back to `10`. |
| `after` | `String` | The previous page's `pageInfo.endCursor`, sent with the same `first`. |

`last` and `before` are **not supported** — paginate forward with `first` and `after`.

### Filters

| Argument | Type | Match | Example |
|----------|------|-------|---------|
| `id` | `Int` | Exact — the order id. | `45` |
| `increment_id` | `String` | Partial (contains). | `"0000000"` |
| `customer_name` | `String` | Partial (contains). | `"Jane"` |
| `status` | `String` | Exact — the order status. | `"completed"` |
| `method_title` | `String` | Exact — the payment method title. | `"Cash On Delivery"` |
| `grand_total_from` / `grand_total_to` | `Float` | Inclusive range on the order grand total. | `100` |
| `created_at_from` / `created_at_to` | `String` | Inclusive date range, `Y-m-d`. | `"2026-07-01"` |

### Sorting

| Argument | Type | Values |
|----------|------|--------|
| `sort` | `String` | `id` (default), `increment_id`, `customer_name`, `created_at`, `grand_total`, `method_title`, `status`. A `column-asc` / `column-desc` form is also accepted. |
| `order` | `String` | `asc` or `desc` (default `desc`). |

## Response fields

| Field | Type | Meaning |
|-------|------|---------|
| `_id` | `Int` | The order id — pass it as `orderId` when reading returnable items or creating the return. |
| `incrementId` | `String` | The human-facing order number. |
| `status` | `String` | The order status. |
| `customerName` | `String` | The customer on the order. |
| `isGuest` | `Boolean` | Whether the order was placed as a guest. |
| `grandTotal` / `formattedGrandTotal` | `Float` / `String` | Order total, raw and formatted in the order's currency. |
| `orderCurrencyCode` | `String` | The currency the order was placed in. |
| `methodTitle` | `String` | The payment method title. |
| `totalQtyOrdered` | `Int` | Quantity on the order. |
| `totalRmaQty` | `Int` | Quantity already placed on returns. |
| `returnableQty` | `Int` | Quantity still returnable — the reason the row qualifies. |
| `createdAt` | `String` | When the order was placed. |
| `id` | `ID!` | The Relay node id. This resource is exposed as a collection only, with no single-record route, so it is a generated IRI that addresses nothing — select `_id` and address orders by that. See [Identifiers](/api/graphql-api/identifiers#when-id-is-not-an-address-you-can-fetch). |

`returnableQty` is a server-computed cap, not a column: it already accounts for quantity canceled, refunded or put on an earlier return, and for each item's return window. Do not recompute it client-side from `totalQtyOrdered` and `totalRmaQty`.

## Errors

| Condition | Result |
|-----------|--------|
| The role lacks `sales.rma.requests.create` | HTTP `200`, a permission entry in `errors[]`, `null` in `data` |

An empty result is not an error — a store with nothing inside a return window answers an empty connection.

Permission: `sales.rma.requests.create`. Note that **listing** these orders needs the **create** permission, not the read one: the list exists only to open a return.

## Related

- [List Returnable Items (GraphQL)](./list-returnable-items.md) — the per-item quantity caps
- [Create Return (GraphQL)](../mutations/create-return.md)
- [Returns overview](/api/graphql-api/admin/sales/returns/)
