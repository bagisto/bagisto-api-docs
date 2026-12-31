---
outline: false
apiType: rest
examples:
  - id: admin-transaction-detail
    title: Get a Transaction by ID
    description: A single payment transaction, with every column, the raw gateway data blob and a short summary of the linked order.
    query: |
      curl -X GET "https://your-domain.com/api/admin/transactions/4" \
        -H "Authorization: Bearer <access_token>" \
        -H "Accept: application/json"
    variables: |
      {}
    response: |
      {
        "id": 4,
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
        "createdAt": "2026-05-20 12:35:00",
        "updatedAt": "2026-05-20 12:35:00",
        "order": {
          "id": 8,
          "incrementId": "00000000008",
          "status": "processing",
          "customerName": "John Doe",
          "customerEmail": "john.doe@example.com",
          "grandTotal": 99.99,
          "orderCurrencyCode": "USD"
        }
      }
    commonErrors:
      - error: Unauthenticated (401)
        cause: Missing, malformed, expired or revoked Bearer token
        solution: Send a valid admin access token or API token in the Authorization header. See the Authentication page.
      - error: Forbidden (403)
        cause: The admin's role lacks sales.transactions.view
        solution: Grant the permission to the role.
      - error: Not Found (404)
        cause: No transaction has that id
        solution: Read ids from the transactions list.
---

# Get a Transaction by ID

Returns one payment transaction: every column, the raw gateway `data` blob, and a short summary of the linked order. It is the single-record view of the transactions list.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/transactions/{id}` | GET |

## Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | integer | The transaction id. Read ids from [List Order Transactions](/api/rest-api/admin/sales/transactions/list). |

## Permission

`sales.transactions.view`

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The transaction row id |
| `transactionId` | string | The gateway's transaction id |
| `invoiceId` | integer | The invoice this transaction paid, if any |
| `orderId` | integer | The parent order id |
| `orderIncrementId` | string | The parent order's human-facing number |
| `amount` | number | The transaction amount |
| `formattedAmount` | string | The amount, currency-formatted |
| `status` | string | The transaction status, such as `paid` or `pending` |
| `type` | string | The transaction type, such as `capture` |
| `paymentMethod` | string | The payment method code |
| `paymentTitle` | string | The payment method's title |
| `data` | object \| null | The verbatim gateway response. Its shape varies by gateway |
| `order` | object | A short order summary: `id`, `incrementId`, `status`, `customerName`, `customerEmail`, `grandTotal`, `orderCurrencyCode` |
| `createdAt` / `updatedAt` | string | Timestamps |

## Errors

| Status | Meaning |
|--------|---------|
| `401` | No valid Bearer token |
| `403` | The role lacks `sales.transactions.view` |
| `404` | No transaction has this id |

## Related Resources

- [List Order Transactions](/api/rest-api/admin/sales/transactions/list)
- [Record a Payment](/api/rest-api/admin/sales/transactions/create)
- [GraphQL: Get a Transaction by ID](/api/graphql-api/admin/sales/transactions/detail)
