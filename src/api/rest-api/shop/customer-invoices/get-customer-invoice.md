---
outline: false
examples:
  - id: get-customer-invoice
    title: Get an Invoice of the Customer
    description: Retrieve details of a specific customer invoice by ID.
    request: |
      GET /api/shop/customer-invoices/1
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    response: |
      HTTP/1.1 200 OK

      {
        "id": 5,
        "incrementId": "5",
        "state": "paid",
        "emailSent": true,
        "totalQty": 1,
        "baseCurrencyCode": "USD",
        "channelCurrencyCode": "USD",
        "orderCurrencyCode": "USD",
        "subTotal": 24.99,
        "baseSubTotal": 24.99,
        "grandTotal": 34.99,
        "baseGrandTotal": 34.99,
        "shippingAmount": 10,
        "baseShippingAmount": 10,
        "taxAmount": 0,
        "baseTaxAmount": 0,
        "discountAmount": 0,
        "baseDiscountAmount": 0,
        "shippingTaxAmount": 0,
        "baseShippingTaxAmount": 0,
        "subTotalInclTax": 24.99,
        "baseSubTotalInclTax": 24.99,
        "shippingAmountInclTax": 10,
        "baseShippingAmountInclTax": 10,
        "transactionId": null,
        "reminders": 0,
        "nextReminderAt": null,
        "createdAt": "2026-07-21T17:58:29+05:30",
        "updatedAt": "2026-07-21T17:58:30+05:30",
        "downloadUrl": "https://yourstore.com/api/shop/customer-invoices/5/pdf",
        "items": [
          "/api/customer_invoice_items/11"
        ],
        "addresses": [
          "/api/customer_invoice_addresses/210",
          "/api/customer_invoice_addresses/211"
        ]
      }
    commonErrors:
      - error: 404 Not Found
        cause: Invoice with specified ID does not exist
        solution: Verify the invoice ID and ensure it belongs to the authenticated customer's orders
      - error: 403 Forbidden
        cause: The record belongs to another customer
        solution: Use an id from this customer's own list
      - error: 401 Unauthorized
        cause: The X-STOREFRONT-KEY header is missing (missing_key), or the customer token is missing or invalid
        solution: Send a valid storefront key, then log in and send the returned accessToken as Authorization Bearer
      - error: 403 Forbidden
        cause: invalid_key - the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid key for this channel and check the key's IP allow list.
      - error: 401 Unauthorized
        cause: No customer token was sent, or it is unknown, expired or revoked
        solution: Check the storefront key is active, and log in to obtain a customer accessToken

---

# Get an Invoice of the Customer

Retrieve detailed information for a specific customer invoice by its ID. Customers can only access invoices from their own orders — requesting another customer's invoice returns a `403`. An invoice that does not exist returns `404`.

## Endpoint

```
GET /api/shop/customer-invoices/{id}
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | Bearer token (customer login required) |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | Customer invoice ID |

## Response Fields (200 OK)

One invoice, flat. The field set is identical to a row of [List Invoices for the Authenticated Customer](/api/rest-api/shop/customer-invoices/get-customer-invoices) — there is no extra detail on this endpoint.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Invoice ID. |
| `incrementId` | string | Invoice number shown to the customer. |
| `state` | string | `pending`, `pending_payment`, `paid`, `overdue`, or `refunded`. |
| `emailSent` | boolean | Whether the invoice email has gone out. |
| `totalQty` | integer | Units covered by this invoice. |
| `orderCurrencyCode` / `baseCurrencyCode` / `channelCurrencyCode` | string | Currency the order was placed in, the store's base currency, and the channel's. |
| `subTotal` / `baseSubTotal` / `subTotalInclTax` / `baseSubTotalInclTax` | float | Line total, before and including tax. |
| `grandTotal` / `baseGrandTotal` | float | Invoice total. |
| `shippingAmount` / `baseShippingAmount` / `shippingAmountInclTax` / `baseShippingAmountInclTax` | float | Shipping charged. |
| `taxAmount` / `baseTaxAmount` / `shippingTaxAmount` / `baseShippingTaxAmount` | float | Tax charged. |
| `discountAmount` / `baseDiscountAmount` | float | Discount applied. |
| `transactionId` | string | Payment-gateway transaction reference, `null` when the payment was not recorded against one. |
| `reminders` | integer | Payment reminders sent so far. |
| `nextReminderAt` | string | When the next reminder is due, `null` when none is scheduled. |
| `downloadUrl` | string | Absolute URL of the PDF. It still requires both auth headers, so it is a request URL rather than a shareable link. |
| `items` / `addresses` | array | IRI references to the invoice lines and the order's addresses. |
| `createdAt` / `updatedAt` | string | ISO 8601 timestamps. |

`items` and `addresses` are identifiers, not fetchable endpoints — the resources behind them expose no read operation. The invoiced line items are available from the parent order's `items` and `invoices` blocks on [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order), and on the invoice PDF. Over GraphQL the `customerInvoice` query returns them as selectable nested objects.

## Error Responses

| Status | Body `detail` | Cause |
|--------|---------------|-------|
| `404` | `Customer invoice with ID "999999" not found` | No such invoice. |
| `403` | — | The invoice belongs to another customer's order. |
| `403` | `invalid_key` | The storefront key is invalid or inactive, or not allowed from this IP address. |
| `401` | `Unauthenticated. Please login to perform this action` | No customer token was sent, or it is unknown, expired or revoked. |
| `401` | — | The `X-STOREFRONT-KEY` header is missing (`missing_key`), or the customer token is present but invalid. |

## Use Cases

- **Invoice detail screen** — read one invoice by the `id` carried in the list, and offer the PDF from `downloadUrl`.
- **Payment-status check** — re-read after an offline payment to see `state` move from `pending_payment` to `paid`.

## Best Practices

- **Fetch the list instead when showing several invoices** — this endpoint returns no more fields than a list row, and `?order_id=` on the list already scopes them to one order.
- **Read the line items from the parent order** — the order detail carries them in full.
- **Read `403` as "not yours" and `404` as "not there"** — the two answers are different.

## Related Resources

- [List Invoices for the Authenticated Customer](/api/rest-api/shop/customer-invoices/get-customer-invoices) — every invoice raised against the customer's orders
- [Download Invoice PDF](/api/rest-api/shop/customer-invoices/download-customer-invoice-pdf) — the invoice as a PDF stream
- [List the Customer's Orders](/api/rest-api/shop/customer-orders/get-customer-orders) — the customer's order history
- [Get the Customer Profile](/api/rest-api/shop/customers/get-customer-profile) — read the authenticated customer's account details
