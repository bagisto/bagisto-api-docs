---
outline: false
examples:
  - id: get-customer-order-shipment-items
    title: List the Customer's Shipped Items
    description: Retrieve the shipped lines across every shipment of the authenticated customer's orders, newest first.
    request: |
      curl -X GET "http://localhost/api/shop/customer-order-shipment-items" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 200 OK
      X-Total-Count: 3
      X-Page: 1
      X-Per-Page: 30
      X-Total-Pages: 1

      [
        {
          "id": 3,
          "name": "Coastal Breeze Men's Blue Zipper Hoodie",
          "description": null,
          "sku": "mj-coastal-hoodie",
          "qty": 1,
          "weight": 1,
          "price": "55.9900",
          "basePrice": "55.9900",
          "total": "55.9900",
          "baseTotal": "55.9900",
          "priceInclTax": "55.9900",
          "basePriceInclTax": "55.9900",
          "productId": 59,
          "productType": "Webkul\\Product\\Models\\Product",
          "additional": {
            "locale": "en",
            "quantity": 1,
            "is_buy_now": "0",
            "product_id": "59"
          },
          "createdAt": "2026-07-22T11:04:18+05:30",
          "updatedAt": "2026-07-22T11:04:18+05:30",
          "shipment": "/api/shop/customer-order-shipments/2"
        },
        {
          "id": 2,
          "name": "Acme Drawstring Bag",
          "description": null,
          "sku": "ACME-DRAWBAG-001",
          "qty": 2,
          "weight": 1,
          "price": "24.9900",
          "basePrice": "24.9900",
          "total": "49.9800",
          "baseTotal": "49.9800",
          "priceInclTax": "27.4890",
          "basePriceInclTax": "27.4890",
          "productId": 31,
          "productType": "Webkul\\Product\\Models\\Product",
          "additional": {
            "locale": "en",
            "quantity": 2,
            "is_buy_now": "0",
            "product_id": "31"
          },
          "createdAt": "2026-07-21T18:11:02+05:30",
          "updatedAt": "2026-07-21T18:11:02+05:30",
          "shipment": "/api/shop/customer-order-shipments/1"
        }
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: The X-STOREFRONT-KEY header is missing (missing_key), or the customer token is present but invalid or expired
        solution: Send a valid storefront key, and refresh or renew the customer access token.
      - error: 403 Forbidden
        cause: invalid_key - the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid key for this channel and check the key's IP allow list.
      - error: 401 Unauthorized
        cause: No customer token was sent, or it is unknown, expired or revoked
        solution: Check the storefront key is active, and log in to obtain a customer accessToken.
      - error: Empty array
        cause: None of the customer's orders has shipped yet
        solution: An order with no shipment has no shipped items; this is normal, not an error.

---

# List the Customer's Shipped Items

Return the shipped lines across every shipment of the authenticated customer's orders, newest first. Where [List Shipments for the Authenticated Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipments) answers "which parcels went out", this answers "what was in them" — one flat list of lines, each pointing back at the parcel it travelled in.

It is the right call for a "what has arrived" view that is organised by product rather than by parcel. For a parcel-oriented view, read the shipments and follow their `items` instead.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/customer-order-shipment-items` | GET |

## Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Declared on the operation, but not read. See below. |
| `per_page` | integer | Declared on the operation, but not read. See below. |

The operation declares no filters at all — there is no `order_id`, no `shipment_id` and no `sku` parameter. Every shipped line of every order comes back in one set, newest first.

### Paging

`page` and `per_page` are declared on this operation, as they are on every storefront collection, but **this provider does not read them**. It fixes its own window and always returns the newest **thirty** lines as page one. Sending `?page=2` or `?per_page=50` changes nothing. [List Shipments for the Authenticated Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipments) behaves the same way, with a page of ten.

Because there is no filter either, a client that needs lines beyond the newest thirty has to come at them from the other direction: read the customer's orders, and take the shipped lines from each order's embedded `shipments[].items` on [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order). The GraphQL `customerOrderShipmentItems` query accepts real forward cursors (`first` and `after`) and is the better fit when the whole history must be walked.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <accessToken>` of the signed-in customer |
| `Accept` | No | `application/json` |

`X-Locale`, `X-Channel` and `X-Currency` are declared on the operation. They do not re-translate or re-convert anything here: a shipment line is a snapshot taken when the parcel was raised, so `name` is the product name as it stood then and the money is in the order's own currency, whatever `X-Currency` says.

## Response

The body is a **bare JSON array** of shipped lines. There is no wrapper object, no `data` key and no `meta` block; the paging totals come back as headers.

| Header | Meaning |
|--------|---------|
| `X-Total-Count` | Shipped lines the customer has in all |
| `X-Page` | The page returned — always `1` here |
| `X-Per-Page` | The page size in force — always `30` here |
| `X-Total-Pages` | Pages at that size |

`X-Total-Count` reports the full count even though the body holds at most thirty rows, so a client can tell that more exist.

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Shipped-line ID. Use it on [Get a Shipped Item of the Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipment-item). |
| `name` | string | Product name as captured when the parcel was raised. |
| `description` | string | Item description captured on the order, often `null`. |
| `sku` | string | SKU as shipped. |
| `qty` | integer | Quantity that went out in this parcel — not the quantity ordered. |
| `weight` | float | Weight recorded for the shipped quantity. |
| `price` / `basePrice` | string | Unit price, in the order's currency and in the store's base currency. Decimal strings. |
| `total` / `baseTotal` | string | Line total, in both currencies. Decimal strings. |
| `priceInclTax` / `basePriceInclTax` | string | Unit price including tax, in both currencies. |
| `productId` | integer | The catalog product the line was created from. |
| `productType` | string | The product's **model class**, e.g. `Webkul\Product\Models\Product` — copied from the order line's polymorphic type. |
| `additional` | array | The opaque JSON the order line carried, copied through. |
| `createdAt` / `updatedAt` | string | ISO 8601 timestamps. |
| `shipment` | string | IRI of the parcel this line travelled in, e.g. `/api/shop/customer-order-shipments/1`. |

Two things catch people out in that table.

- **The money is a string, not a number.** These are `decimal(12,4)` columns returned verbatim, so `"55.9900"` rather than `55.99`. The customer-order endpoints return the same figures as numbers, so a client that handles both has to normalise.
- **`productType` is not the product type.** It holds the Eloquent class behind the polymorphic relation, which is `Webkul\Product\Models\Product` for every ordinary catalog product. The actual product type — `simple`, `configurable`, `bundle` — is not on a shipped line at all; read it from the order line's `type` on [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order).

The line does not name its order either. `shipment` is the only relation it carries, and a shipment carries no order reference of its own, so the path from a shipped line back to an order cannot be walked through this API — keep the association from the order call that produced it.

### `additional`

`additional` is the order line's own extra payload, copied onto the shipment line unchanged. It commonly holds `product_id`, `quantity`, `locale` and `is_buy_now`, and carries selected attribute options for a configurable product and the reserved slot for a booking. It is opaque data rather than a contract: read a key defensively, and do not drive logic from it. The key-by-key breakdown is on the [GraphQL form of this list](/api/graphql-api/shop/queries/get-customer-order-shipment-items), which documents the same payload.

## Scope

The collection is scoped **server-side** through two relations: each line must belong to a shipment whose order carries the authenticated customer's id and a recognised customer type. There is no parameter to widen it and no filter to narrow it, so the set is exactly "the bearer's own shipped lines" and nothing else.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | The shipped lines, possibly an empty array. |
| `401` | The `X-STOREFRONT-KEY` header is missing (`missing_key`), or the customer token is present but invalid or expired (a problem document). |
| `403` | `invalid_key` | The storefront key is invalid or inactive, or not allowed from this IP address. |
| `401` | `Unauthenticated. Please login to perform this action` | No customer token was sent, or it is unknown, expired or revoked. |

No `404` is declared on the collection, and none is returned: a customer with nothing shipped gets `200` with `[]`. The `404` lives on the single-item endpoint.

A request with no token, or with an unknown, expired or revoked one, answers `401`. Sign in again.

The operation declares no `429`, but the per-customer request throttle and the storefront key's own limit both apply. See [Rate Limiting](/api/rate-limiting).

## Use Cases

- **A "what has been delivered" list** — render the lines directly; they are already newest first, so no client-side sort is needed.
- **A reorder shortlist from recent deliveries** — `productId` and `sku` on each line address the catalog, so a "buy it again" strip can be built from the newest thirty without touching the order endpoints.
- **Spotting a partial shipment** — compare `qty` here against `qtyOrdered` on the order line; the order's status alone does not show partial fulfilment.

## Best Practices

- **Do not page this endpoint.** `page` and `per_page` are ignored, and there is no filter to fall back on; use the order endpoints or the GraphQL query for a full history.
- **Parse the money before doing arithmetic.** Every price and total is a decimal string here.
- **Do not read `productType` as the product type.** It is a class name; the type lives on the order line.
- **Treat `additional` as opaque.** Its contents vary by product type and by how the line was added to the cart.
- **Treat an empty array as "nothing shipped".** It is the normal state of an account whose orders are all still being prepared.

## Related Resources

- [Get a Shipped Item of the Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipment-item) — one shipped line by id
- [List Shipments for the Authenticated Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipments) — the parcels these lines travelled in
- [Get a Shipment of the Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipment) — one parcel by id
- [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order) — the order with its lines, shipments and quantities embedded
- [List the Customer's Shipped Items](/api/graphql-api/shop/queries/get-customer-order-shipment-items) — the GraphQL form of this list, with forward cursors
- [Pagination](/api/pagination) — the paging headers and their conventions
