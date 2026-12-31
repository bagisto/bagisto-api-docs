---
outline: false
examples:
  - id: get-customer-orders
    title: List the Customer's Orders
    description: Retrieve the authenticated customer's orders, newest first.
    request: |
      GET /api/shop/customer-orders
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer <accessToken>
    response: |
      HTTP/1.1 200 OK

      [
        {
          "id": 384,
          "incrementId": "383",
          "status": "pending",
          "channelName": "Default",
          "customerEmail": "john.doe@example.com",
          "customerFirstName": "John",
          "customerLastName": "Doe",
          "shippingMethod": "flatrate_flatrate",
          "shippingTitle": "Flat Rate - Flat Rate",
          "couponCode": null,
          "totalItemCount": 1,
          "totalQtyOrdered": 1,
          "grandTotal": 65.99,
          "baseGrandTotal": 65.99,
          "subTotal": 55.99,
          "baseSubTotal": 55.99,
          "taxAmount": 0,
          "shippingAmount": 10,
          "discountAmount": 0,
          "baseCurrencyCode": "USD",
          "orderCurrencyCode": "USD",
          "createdAt": "2026-07-21T18:01:34+05:30",
          "updatedAt": "2026-07-21T18:01:34+05:30",
          "hasNonCancelableBooking": false
        }
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: The X-STOREFRONT-KEY header is missing (missing_key), or the customer token is missing or invalid
        solution: Send a valid storefront key, then log in and send the returned accessToken as Authorization Bearer
      - error: 403 Forbidden
        cause: invalid_key - the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid key for this channel and check the key's IP allow list.
      - error: 401 Unauthorized
        cause: No customer token was sent, or it is unknown, expired or revoked
        solution: Check the storefront key is active, and log in to obtain a customer accessToken
      - error: Empty array
        cause: The customer has placed no orders, or the status filter matched nothing
        solution: Drop the status filter, or check the value against the status list on this page

  - id: get-customer-orders-status
    title: Filter by Status
    description: Return only the orders in one status, five to a page.
    request: |
      GET /api/shop/customer-orders?status=processing&per_page=5&page=1
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer <accessToken>
    response: |
      HTTP/1.1 200 OK

      [
        {
          "id": 362,
          "incrementId": "361",
          "status": "processing",
          "channelName": "Default",
          "customerEmail": "john.doe@example.com",
          "customerFirstName": "John",
          "customerLastName": "Doe",
          "shippingMethod": "free_free",
          "shippingTitle": "Free Shipping - Free Shipping",
          "couponCode": null,
          "totalItemCount": 2,
          "totalQtyOrdered": 3,
          "grandTotal": 149.5,
          "baseGrandTotal": 149.5,
          "subTotal": 149.5,
          "baseSubTotal": 149.5,
          "taxAmount": 0,
          "shippingAmount": 0,
          "discountAmount": 0,
          "baseCurrencyCode": "USD",
          "orderCurrencyCode": "USD",
          "createdAt": "2026-07-14T11:22:07+05:30",
          "updatedAt": "2026-07-16T09:05:41+05:30",
          "hasNonCancelableBooking": false
        }
      ]
    commonErrors:
      - error: Empty array
        cause: No order of the customer is in that status
        solution: Query without the filter to see which statuses the customer's orders actually carry

---

# List the Customer's Orders

Return the order history of the authenticated customer.

## Endpoint

```
GET /api/shop/customer-orders
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | Bearer token of the logged-in customer |

## Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Page of the history to return. Defaults to `1`. |
| `per_page` | integer | Rows per page. Defaults to `10` and is clamped to `50`. |
| `status` | string | Return only orders in this status. Matched exactly against the stored value. |

Orders come back newest first. `page` and `per_page` select the window, and `status` narrows it to one exact stored status. No other parameter is read — `limit` and `sort` are ignored.

## Response

The response is a bare JSON array of orders — one page of them. There is no wrapper object, no `data` key, and no pagination metadata block, so the client tracks the page number itself and stops when a page comes back short.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Order ID. Use it on [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order). |
| `incrementId` | string | Human-facing order number shown to the customer. |
| `status` | string | Current order status — see the list below. |
| `channelName` | string | Sales channel the order was placed on. |
| `customerEmail` | string | Email captured on the order. |
| `customerFirstName` / `customerLastName` | string | Name captured on the order. |
| `shippingMethod` | string | Method code, e.g. `flatrate_flatrate`. |
| `shippingTitle` | string | Human-readable method label. |
| `couponCode` | string | Coupon applied at checkout, `null` when none was used. |
| `totalItemCount` | integer | Number of distinct line items. |
| `totalQtyOrdered` | integer | Sum of the quantities across those lines. |
| `grandTotal` / `baseGrandTotal` | decimal | Order total in the order currency and in the store's base currency. |
| `subTotal` / `baseSubTotal` | decimal | Line-item total before tax, shipping, and discount. |
| `taxAmount` | decimal | Tax charged. |
| `shippingAmount` | decimal | Shipping charged. |
| `discountAmount` | decimal | Discount applied. |
| `orderCurrencyCode` / `baseCurrencyCode` | string | Currency the order was placed in, and the store's base currency. |
| `createdAt` / `updatedAt` | string | ISO 8601 timestamps. |
| `hasNonCancelableBooking` | boolean | `true` when the order holds a booking that can no longer be canceled, which is what blocks `POST /api/shop/customer-orders/{id}/cancel`. |

Amounts are raw numbers, not formatted strings — apply the currency symbol from `orderCurrencyCode` on the client.

## Order Status Values

| Status | Meaning |
|--------|---------|
| `pending` | Placed, payment not yet confirmed. |
| `pending_payment` | Awaiting an offline payment such as a bank transfer. |
| `processing` | Payment confirmed, order being prepared. |
| `completed` | Fully invoiced and shipped. |
| `canceled` | Canceled before fulfilment. |
| `closed` | Fully refunded. |
| `fraud` | Flagged by the store as fraudulent. |

## Use Cases

- **Account order history** — call the endpoint with no parameters and render the first page; the newest order is already first, so no client-side sort is needed. Raise `per_page` or walk `page` for a longer history.
- **"Open orders" tab** — a status filter is one value only, so an open-orders view needs one call per status (`?status=pending`, `?status=processing`) merged on the client.
- **Reorder shortcut** — `id` from a row addresses `POST /api/shop/customer-orders/{id}/reorder`, which adds the order's items to the cart in one call; [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order) is only needed when the cart is rebuilt line by line.
- **Cancel from the list** — the same `id` addresses `POST /api/shop/customer-orders/{id}/cancel`; check `hasNonCancelableBooking` before offering the button.

## Best Practices

- **Read `incrementId`, not `id`, in the UI** — `id` is the internal row identifier and does not match the number on the customer's confirmation email.
- **Page with `page` and `per_page`, and expect ten rows by default** — the endpoint reports no total, so treat a page shorter than `per_page` as the last one. `per_page` above `50` is clamped, not honoured.
- **Compare `grandTotal` against `baseGrandTotal` before displaying** — they diverge whenever the order was placed in a non-base currency, and only `grandTotal` matches what the customer paid.
- **Treat an empty array as "no orders", not an error** — a customer with no purchases and an unmatched status filter both return `200` with `[]`.

## Related Resources

- [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order) — one order with its lines, addresses, and payment
- [Place the Order](/api/rest-api/shop/checkout/place-order) — turn the prepared cart into an order
- [Get the Customer Profile](/api/rest-api/shop/customers/get-customer-profile) — read the authenticated customer's account details
