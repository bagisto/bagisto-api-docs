---
outline: false
apiType: rest
examples:
  - id: admin-returnable-orders
    title: List the Orders a Return Can Be Opened For
    description: The order picker of the admin RMA create form — orders that still hold an item inside its return window with quantity not yet put on a return. Returned in a { data, meta } envelope.
    request: |
      curl -X GET "https://your-domain.com/api/admin/rma/requests/orders?per_page=10" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
    response: |
      HTTP/1.1 200 OK

      {
        "data": [
          {
            "id": 45,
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
        ],
        "meta": {
          "currentPage": 1,
          "perPage": 10,
          "lastPage": 1,
          "total": 1,
          "from": 1,
          "to": 1
        }
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: The bearer token is missing or invalid, its admin session was revoked, or the access token has expired
        solution: Refresh the admin access token, or sign in again.
      - error: 403 Forbidden
        cause: The role lacks sales.rma.requests.create
        solution: Grant the create permission to the admin's role — read access to returns alone is not enough for this listing.
---

# List the Orders a Return Can Be Opened For

Returns the orders a return request can still be raised against — the **order picker of the admin RMA create form**. Use it as the first step of creating a return: pick an order here, then read [its returnable items](/api/rest-api/admin/sales/returns/list-returnable-items) for the per-item quantity caps, then [create the return](/api/rest-api/admin/sales/returns/create-return).

The eligibility rules are core's own, shared with the admin screen, so this listing and the panel always agree about which orders may be returned.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/rma/requests/orders` | GET |

## Which Orders Qualify

An order appears here when all three hold:

1. **Its status is not `canceled`, `closed`, `fraud` or `pending_payment`.** Every other status qualifies, including `pending` and `processing`.
2. **It still holds at least one item inside its return window.** An item counts only when returns were enabled for it at the moment the order was placed — which is also where product-type eligibility is settled — and the days elapsed since the item was created do not exceed its own return period.
3. **Not all of that quantity has been put on a return yet.** The quantity ordered across those eligible items must exceed the quantity already placed on RMA requests.

Note what is **not** a condition: the order does not have to be invoiced or shipped. An unshipped order whose items are still inside their return window is listed, because core's rule is the return window and the remaining quantity, not the fulfilment state.

## Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | integer | No | Page, 1-based. Anything below `1` is treated as `1`. |
| `per_page` | integer | No | Items per page. Default `10`, capped at `50`; `0` or less falls back to `10`. |
| `id` | integer | No | Exact order id. |
| `increment_id` | string | No | Partial, case-insensitive match on the order increment id. |
| `customer_name` | string | No | Partial match on the order's first and last name joined. |
| `status` | string | No | Exact order status. |
| `method_title` | string | No | Exact payment method title, as it reads on the order. |
| `grand_total_from` | number | No | Minimum grand total, inclusive. |
| `grand_total_to` | number | No | Maximum grand total, inclusive. |
| `created_at_from` | string | No | Orders placed on or after this date (`Y-m-d`). |
| `created_at_to` | string | No | Orders placed on or before this date (`Y-m-d`). |
| `sort` | string | No | Sort column: `id` (default), `increment_id`, `customer_name`, `created_at`, `grand_total`, `method_title` or `status`. |
| `order` | string | No | `asc` or `desc`. Default `desc`. |

Supplying several filters narrows the result (logical AND).

Two details the spec does not state, confirmed in `src/Admin/State/Concerns/AbstractAdminCollectionProvider.php`:

- A `sort` naming a column outside the list above is **ignored** and the listing falls back to `id`, rather than answering an error. Likewise any `order` other than `asc` is treated as `desc`.
- The compound form `?sort=created_at-asc` is accepted as well as the split `?sort=created_at&order=asc`; an explicit `order` wins over the suffix.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <token>` — an admin access token or an admin API token |
| `Accept` | No | `application/json` |

## Response Fields

`200 OK`, as a `{ data, meta }` envelope. Each entry of `data` carries:

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The order id. Pass it as `order_id` to [List the Returnable Items of an Order](/api/rest-api/admin/sales/returns/list-returnable-items). |
| `incrementId` | string \| null | The order increment id, as it is shown to the customer. |
| `status` | string \| null | The order status. |
| `customerName` | string \| null | The order's first and last name joined, `null` when the order carries neither. |
| `isGuest` | boolean | Whether the order was placed by a guest. |
| `grandTotal` | number \| null | The grand total in the order currency. |
| `formattedGrandTotal` | string \| null | The same total formatted in the order currency, ready to display. |
| `orderCurrencyCode` | string \| null | The order currency. |
| `methodTitle` | string \| null | The payment method title. |
| `totalQtyOrdered` | integer | Quantity ordered **across the eligible items only** — items outside their return window are not counted. |
| `totalRmaQty` | integer | Quantity of those items already placed on returns. |
| `returnableQty` | integer | What is left: `totalQtyOrdered` minus `totalRmaQty`, never below `0`. |
| `createdAt` | string \| null | When the order was placed, ISO-8601. |

`meta` carries `currentPage`, `perPage`, `lastPage`, `total`, `from` and `to`.

`returnableQty` is an order-level hint for the picker, not a cap you may rely on when posting a return. The per-item caps that the server actually enforces come from [the returnable items listing](/api/rest-api/admin/sales/returns/list-returnable-items).

## Permission

`sales.rma.requests.create`

This is the one read in the Returns menu that takes the **create** key rather than `sales.rma.requests`: the listing exists to feed the create form, so a role that may view returns but not open them does not get it.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | The orders a return can be opened for, in a `{ data, meta }` envelope. |
| `401` | The bearer token is missing or invalid, its session was revoked or its admin is inactive (`unauthenticated`), the access token expired (`access_token_expired` — refresh and retry), or the API token expired or was revoked (`api_token_expired`, `api_token_revoked`). |
| `403` | The role lacks `sales.rma.requests.create`, or the API token is being used from a domain it is not allowed from (`api_token_domain_mismatch`). |

No `404` is declared — filters that match nothing answer `200` with an empty `data` array.

## Related Resources

- [Returns (RMA)](/api/rest-api/admin/sales/returns/) — the whole returns workflow
- [List the Returnable Items of an Order](/api/rest-api/admin/sales/returns/list-returnable-items) — the trusted per-item quantity caps for the order you picked
- [List Return Reasons](/api/rest-api/admin/sales/returns/list-return-reasons) — the reasons available for the chosen resolution type
- [Create a Return](/api/rest-api/admin/sales/returns/create-return) — post the return once the order, items and reason are chosen
- [List Returns](/api/rest-api/admin/sales/returns/list-returns) — the queue of returns already raised
