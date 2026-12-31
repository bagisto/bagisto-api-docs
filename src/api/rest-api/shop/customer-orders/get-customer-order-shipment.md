---
outline: false
examples:
  - id: get-customer-order-shipment
    title: Get a Shipment of the Customer
    description: Retrieve one shipment of an order the authenticated customer placed, by its shipment id.
    request: |
      curl -X GET "http://localhost/api/shop/customer-order-shipments/1" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 200 OK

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
    commonErrors:
      - error: 404 Not Found
        cause: No shipment has this id
        solution: Take the id from the customer's own shipment list rather than constructing it.
      - error: 403 Forbidden
        cause: The record belongs to another customer
        solution: Use an id from this customer's own list
      - error: 401 Unauthorized
        cause: The X-STOREFRONT-KEY header is missing (missing_key), or the customer token is present but invalid or expired
        solution: Send a valid storefront key, and refresh or renew the customer access token.
      - error: 403 Forbidden
        cause: invalid_key - the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid key for this channel and check the key's IP allow list.
      - error: 401 Unauthorized
        cause: No customer token was sent, or it is unknown, expired or revoked
        solution: Check the storefront key is active, and log in to obtain a customer accessToken.

---

# Get a Shipment of the Customer

Retrieve one shipment of an order placed by the authenticated customer. The field set is the same as a row of [List Shipments for the Authenticated Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipments) — this endpoint is the addressable form of that row, not a richer view of it.

Because the list is capped at ten rows and cannot be paged, the practical reason to call this is to refresh a single parcel a client already knows about: polling `status` and `trackNumber` on a parcel whose id was stored earlier, or resolving a shipment id taken from an order's own `shipments` array.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/customer-order-shipments/{id}` | GET |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | Shipment ID, as returned in `id` on the shipment list or in an order's `shipments` array. |

The spec types this parameter as a string, but the value is the numeric primary key and is looked up as one. Send `1`, not `#1` — `shippingNumber` is a display reference, not an identifier this path accepts.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <accessToken>` of the signed-in customer |
| `Accept` | No | `application/json` |

`X-Locale`, `X-Channel` and `X-Currency` are declared on the operation but change nothing here — the carrier title and inventory source name are stored strings, and the shipment carries no money.

## Response Fields

`200 OK`, with one shipment object. There is no wrapper.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Shipment ID — the value used in this path. |
| `status` | string | `pending`, `shipped` or `canceled`. |
| `totalQty` | integer | Units in this shipment. |
| `totalWeight` | float | Shipped weight, in the store's weight unit. |
| `carrierCode` | string | Carrier code, e.g. `flatrate`, or `null` until one is recorded. |
| `carrierTitle` | string | The carrier's label, e.g. `Flat Rate`. |
| `trackNumber` | string | Tracking number as entered by the store, or `null`. |
| `emailSent` | boolean | Whether the shipment notification has gone out. |
| `customerId` | integer | The owning customer — always the bearer's own id. |
| `customerType` | string | The customer model the shipment is attributed to, e.g. `Webkul\Customer\Models\Customer`. |
| `inventorySourceId` | integer | The inventory source the parcel was picked from, or `null`. |
| `inventorySourceName` | string | That source's name, captured at shipment time. |
| `createdAt` / `updatedAt` | string | ISO 8601 timestamps. |
| `shippingNumber` | string | A display reference, `#` followed by the shipment id. |
| `items` | array | IRIs of the shipped lines — strings such as `/api/shop/customer-order-shipment-items/1`, not nested objects. |

`shippingAddress` and `billingAddress` are declared on the schema as IRI references, but the address resource they point at registers no REST operations in this package, so there is nothing to dereference them against. Read the order's addresses from [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order).

The shipment does not name its order: there is no `orderId` and no order IRI in the declared field set. If a client needs to get from a parcel back to an order, keep the association from whichever call produced the shipment id.

## What a 404 and a 403 Mean

A `404` means no shipment carries this id. A shipment that belongs to an order placed by someone else answers `403`.

The lookup selects the shipment through its order and requires the authenticated customer's id on that order.

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Shipment with ID \"999999\" not found or does not belong to this customer"
}
```

The `detail` quotes the id that was asked for; do not show it to a shopper verbatim.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | The shipment. |
| `401` | The `X-STOREFRONT-KEY` header is missing (`missing_key`), or the customer token is present but invalid or expired. |
| `403` | `invalid_key` | The storefront key is invalid or inactive, or not allowed from this IP address. |
| `401` | `Unauthenticated. Please login to perform this action` | No customer token was sent, or it is unknown, expired or revoked. |
| `404` | No such shipment. |
| `403` | The shipment belongs to another customer. |

A request with no token, or with an unknown, expired or revoked one, answers `401`. Sign in again.

The operation declares no `429`, but the per-customer request throttle and the storefront key's own limit both apply. See [Rate Limiting](/api/rate-limiting).

## Use Cases

- **Polling one parcel** — store the shipment id, then refresh `status` and `trackNumber` from here rather than refetching the whole list.
- **Deep-linking a parcel** — a `/parcels/{id}` route in a storefront maps straight onto this path, and another account's id answers `403`.
- **Resolving an id from an order** — an order's embedded `shipments` array gives the id; this endpoint gives the current state of that parcel without refetching the order.

## Best Practices

- **Never build the id.** Take it from a list or an order; constructing ids turns this into an enumeration attempt that answers `404` every time.
- **Handle `404` as "gone" and `403` as "not yours".** Do not retry either.
- **Poll gently.** A shipment changes when a human in the back office changes it, so a long interval is enough, and the per-customer throttle applies.
- **Do not expect the order.** The response carries no order reference; keep the order context from the call that produced the id.

## Related Resources

- [List Shipments for the Authenticated Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipments) — every shipment, with the `order_id` and `status` filters
- [Get a Shipped Item of the Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipment-item) — one of the lines this shipment's `items` IRIs point at
- [List the Customer's Shipped Items](/api/rest-api/shop/customer-orders/get-customer-order-shipment-items) — the shipped lines across every shipment
- [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order) — the order with its shipments embedded as objects
- [Get a Shipment of the Customer](/api/graphql-api/shop/queries/get-customer-order-shipment) — the GraphQL form of this read
