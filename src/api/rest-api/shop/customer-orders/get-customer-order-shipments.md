---
outline: false
examples:
  - id: get-customer-order-shipments
    title: List Shipments for the Authenticated Customer
    description: Retrieve the shipments of every order the authenticated customer has placed, newest first.
    request: |
      curl -X GET "http://localhost/api/shop/customer-order-shipments" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 200 OK
      X-Total-Count: 2
      X-Page: 1
      X-Per-Page: 10
      X-Total-Pages: 1

      [
        {
          "id": 2,
          "status": "pending",
          "totalQty": 1,
          "totalWeight": 1,
          "carrierCode": null,
          "carrierTitle": null,
          "trackNumber": null,
          "emailSent": false,
          "customerId": 122,
          "customerType": "Webkul\\Customer\\Models\\Customer",
          "inventorySourceId": 1,
          "inventorySourceName": "Default",
          "createdAt": "2026-07-22T11:04:18+05:30",
          "updatedAt": "2026-07-22T11:04:18+05:30",
          "shippingNumber": "#2",
          "items": [
            "/api/shop/customer-order-shipment-items/3"
          ]
        },
        {
          "id": 1,
          "status": "shipped",
          "totalQty": 2,
          "totalWeight": 3,
          "carrierCode": "flatrate",
          "carrierTitle": "Flat Rate",
          "trackNumber": "794698949845",
          "emailSent": true,
          "customerId": 122,
          "customerType": "Webkul\\Customer\\Models\\Customer",
          "inventorySourceId": 1,
          "inventorySourceName": "Default",
          "createdAt": "2026-07-21T18:11:02+05:30",
          "updatedAt": "2026-07-21T18:11:02+05:30",
          "shippingNumber": "#1",
          "items": [
            "/api/shop/customer-order-shipment-items/1",
            "/api/shop/customer-order-shipment-items/2"
          ]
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
        cause: None of the customer's orders has shipped yet, or the order_id or status filter matched nothing
        solution: Drop the filters; an order with no shipment is normal, not an error.

  - id: get-customer-order-shipments-by-order
    title: Scope to One Order
    description: Return only the shipments raised against a single order, which is how an order page shows its parcels.
    request: |
      curl -X GET "http://localhost/api/shop/customer-order-shipments?order_id=3&status=shipped" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 200 OK
      X-Total-Count: 1
      X-Page: 1
      X-Per-Page: 10
      X-Total-Pages: 1

      [
        {
          "id": 1,
          "status": "shipped",
          "totalQty": 2,
          "totalWeight": 3,
          "carrierCode": "flatrate",
          "carrierTitle": "Flat Rate",
          "trackNumber": "794698949845",
          "emailSent": true,
          "customerId": 122,
          "customerType": "Webkul\\Customer\\Models\\Customer",
          "inventorySourceId": 1,
          "inventorySourceName": "Default",
          "createdAt": "2026-07-21T18:11:02+05:30",
          "updatedAt": "2026-07-21T18:11:02+05:30",
          "shippingNumber": "#1",
          "items": [
            "/api/shop/customer-order-shipment-items/1",
            "/api/shop/customer-order-shipment-items/2"
          ]
        }
      ]
    commonErrors:
      - error: Empty array
        cause: The order id belongs to another customer, or that order has no shipment in the given status
        solution: An order of someone else's is filtered out rather than rejected, so verify the id against the customer's own order list.

---

# List Shipments for the Authenticated Customer

Return the shipments raised against the authenticated customer's orders, newest first. It is the REST form of the GraphQL `customerOrderShipments` query, and the call behind a "track my parcels" view: one request covers every order, and `?order_id=N` narrows it to a single one.

A shipment exists only once the store has actually shipped something, so a customer with orders can still get an empty array back. That is the normal state of an order that has not been fulfilled, not an error.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/customer-order-shipments` | GET |

## Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `order_id` | integer | Return only the shipments of this order. `orderId` is accepted as an alias. |
| `status` | string | Return only shipments in this status — `pending`, `shipped` or `canceled`. Matched exactly against the stored value. |
| `page` | integer | Declared on the operation, but not read. See below. |
| `per_page` | integer | Declared on the operation, but not read. See below. |

`order_id` is a filter, not a lookup: an id belonging to another customer narrows the set to nothing and answers `200` with `[]`, rather than `403` or `404`. Filtering on a status the store never uses does the same.

### Paging

`page` and `per_page` are declared on this operation, as they are on every storefront collection, but **this provider does not read them**. It builds its own window and always returns the newest **ten** shipments as page one. Sending `?page=2` or `?per_page=50` changes nothing about the response. The same is true of [List the Customer's Shipped Items](/api/rest-api/shop/customer-orders/get-customer-order-shipment-items), which fixes its page at thirty.

A client that needs to reach beyond those ten should narrow with `order_id` — walking the customer's orders with [List the Customer's Orders](/api/rest-api/shop/customer-orders/get-customer-orders), which does honour `page` and `per_page`, and asking for each order's shipments in turn. The GraphQL `customerOrderShipments` query accepts real cursors (`first`, `after`, `last`, `before`) and is the better fit when a long shipment history has to be paged in one query.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <accessToken>` of the signed-in customer |
| `Accept` | No | `application/json` |

`X-Locale`, `X-Channel` and `X-Currency` are declared on the operation, but no field in this payload is localised or converted — the carrier title and the inventory source name are stored strings, and no money is returned at this level.

## Response

The body is a **bare JSON array** of shipments. There is no wrapper object, no `data` key and no `meta` block; the paging totals come back as headers instead.

| Header | Meaning |
|--------|---------|
| `X-Total-Count` | Shipments matching the filters, across all pages |
| `X-Page` | The page returned — always `1` here |
| `X-Per-Page` | The page size in force — always `10` here |
| `X-Total-Pages` | Pages at that size |

`X-Total-Count` is the useful one: it reports the full count even though the body holds at most ten rows, so a client can tell that more exist.

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Shipment ID. Use it on [Get a Shipment of the Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipment). |
| `status` | string | `pending`, `shipped` or `canceled`. |
| `totalQty` | integer | Units in this shipment. |
| `totalWeight` | float | Shipped weight, in the store's weight unit. |
| `carrierCode` | string | Carrier code, e.g. `flatrate`. `null` until the store records a carrier. |
| `carrierTitle` | string | The carrier's label, e.g. `Flat Rate`. |
| `trackNumber` | string | Tracking number as entered by the store, or `null`. |
| `emailSent` | boolean | Whether the shipment notification has gone out to the customer. |
| `customerId` | integer | The owning customer — always the bearer's own id. |
| `customerType` | string | The customer model the shipment is attributed to, e.g. `Webkul\Customer\Models\Customer`. |
| `inventorySourceId` | integer | The inventory source the parcel was picked from, or `null`. |
| `inventorySourceName` | string | That source's name, captured at shipment time. |
| `createdAt` / `updatedAt` | string | ISO 8601 timestamps. `createdAt` is when the parcel was raised. |
| `shippingNumber` | string | A display reference, computed as `#` followed by the shipment id — `#1`, `#2`. It is not a separate stored number. |
| `items` | array | IRIs of the shipped lines, each addressing [Get a Shipped Item of the Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipment-item). |

The spec declares the shipped lines as **IRI references, not nested objects** — strings such as `/api/shop/customer-order-shipment-items/1`. Take the numeric id from the end of the string and fetch the line itself, or read the lines from the order instead; an order-detail call already embeds them.

`shippingAddress` and `billingAddress` are declared on the schema as IRI references as well, but the address resource they point at registers no REST operations in this package, so there is no endpoint to dereference them against. Read the order's addresses from [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order), which embeds both as objects.

### No order reference on a row

A shipment row does **not** carry the order it belongs to — there is no `orderId` and no order IRI in the declared field set, even though shipments are stored against an order and `order_id` filters on it. A client cannot group an unfiltered response by order. Either call once per order with `?order_id=N`, or read the order's own `shipments` array from [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order), which keeps the association.

## Scope

The collection is scoped **server-side** to the bearer's own orders: shipments are selected through their order, which must carry the authenticated customer's id and a customer type the package recognises. No parameter widens that, and `order_id` can only narrow within it, so this endpoint cannot be used to enumerate another customer's parcels.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | The shipments, possibly an empty array. |
| `401` | The `X-STOREFRONT-KEY` header is missing (`missing_key`), or the customer token is present but invalid or expired (a problem document). |
| `403` | `invalid_key` | The storefront key is invalid or inactive, or not allowed from this IP address. |
| `401` | `Unauthenticated. Please login to perform this action` | No customer token was sent, or it is unknown, expired or revoked. |

No `404` is declared on the collection, and none is returned: a filter that matches nothing answers `200` with `[]`. The `404` lives on the single-shipment endpoint.

A request with no token, or with an unknown, expired or revoked one, answers `401`. Sign in again.

The operation declares no `429`, but the per-customer request throttle and the storefront key's own limit both apply. See [Rate Limiting](/api/rate-limiting).

## Use Cases

- **A parcel-tracking page** — call with no parameters for a cross-order view, and render `trackNumber` against `carrierTitle` for each row that has one.
- **The shipments block on an order page** — `?order_id=N` is the scoped form, and it keeps the page to one request.
- **"Has it shipped yet?"** — `?order_id=N&status=shipped` answers with an empty array until it has, without parsing the order's status.
- **Counting parcels without fetching them** — read `X-Total-Count` from a filtered call rather than measuring the array, which is capped at ten.

## Best Practices

- **Do not page this endpoint.** `page` and `per_page` are ignored; narrow with `order_id` or use the GraphQL query instead.
- **Expect `null` carriers.** A `pending` shipment usually has no `carrierCode`, `carrierTitle` or `trackNumber` yet, so a tracking link must be conditional.
- **Resolve `items` yourself or avoid them.** They arrive as IRI strings; if the UI needs names and quantities, read the order's own shipment items instead of fetching each IRI.
- **Treat an empty array as "nothing shipped".** It is also what a foreign `order_id` returns, so never infer an error from it.
- **Show `shippingNumber` as given.** It is `#<id>` by construction — do not reformat it into an order number, which it is not.

## Related Resources

- [Get a Shipment of the Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipment) — one shipment by id
- [List the Customer's Shipped Items](/api/rest-api/shop/customer-orders/get-customer-order-shipment-items) — the shipped lines across every shipment
- [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order) — the order with its shipments, invoices and refunds embedded
- [List the Customer's Orders](/api/rest-api/shop/customer-orders/get-customer-orders) — the order history, which does honour `page` and `per_page`
- [List Shipments for the Authenticated Customer](/api/graphql-api/shop/queries/get-customer-order-shipments) — the GraphQL form of this list, with cursor pagination
- [Pagination](/api/pagination) — the paging headers and their conventions
