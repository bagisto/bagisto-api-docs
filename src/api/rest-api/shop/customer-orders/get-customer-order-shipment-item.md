---
outline: false
examples:
  - id: get-customer-order-shipment-item
    title: Get a Shipped Item of the Customer
    description: Retrieve one shipped line of the authenticated customer's shipments, by its id.
    request: |
      curl -X GET "http://localhost/api/shop/customer-order-shipment-items/1" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 200 OK

      {
        "id": 1,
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
    commonErrors:
      - error: 404 Not Found
        cause: No shipped line has this id, or it belongs to another customer's shipment — the two are indistinguishable
        solution: Take the id from the shipment's own items IRIs or from the shipped-item list, rather than constructing it.
      - error: 401 Unauthorized
        cause: The X-STOREFRONT-KEY header is missing (missing_key), or the customer token is present but invalid or expired
        solution: Send a valid storefront key, and refresh or renew the customer access token.
      - error: 403 Forbidden
        cause: The storefront key is invalid or inactive (invalid_key), or no customer token was sent at all
        solution: Check the storefront key is active, and log in to obtain a customer accessToken.

---

# Get a Shipped Item of the Customer

Retrieve one shipped line of the authenticated customer's shipments. The field set is identical to a row of [List the Customer's Shipped Items](/api/rest-api/shop/customer-orders/get-customer-order-shipment-items) — this is the addressable form of that row, not a fuller view of it.

Its main use is resolving an IRI. A shipment's `items` come back as strings such as `/api/shop/customer-order-shipment-items/1`, and this is the endpoint they address.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/customer-order-shipment-items/{id}` | GET |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | Shipped-line ID — the numeric id on a row of the shipped-item list, or the last segment of an `items` IRI on a shipment. |

The spec types this parameter as a string, but the value is the numeric primary key and is looked up as one. Both the full IRI and the bare id appear in the GraphQL schema for the same record; this REST path takes the bare numeric id.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <accessToken>` of the signed-in customer |
| `Accept` | No | `application/json` |

`X-Locale`, `X-Channel` and `X-Currency` are declared on the operation but change nothing. A shipped line is a snapshot taken when the parcel was raised: `name` is the product name as it stood then, and the money is in the order's own currency.

## Response Fields

`200 OK`, with one shipped line. There is no wrapper.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Shipped-line ID — the value used in this path. |
| `name` | string | Product name as captured when the parcel was raised. |
| `description` | string | Item description captured on the order, often `null`. |
| `sku` | string | SKU as shipped. |
| `qty` | integer | Quantity that went out in this parcel — not the quantity ordered. |
| `weight` | float | Weight recorded for the shipped quantity. |
| `price` / `basePrice` | string | Unit price, in the order's currency and in the store's base currency. Decimal strings. |
| `total` / `baseTotal` | string | Line total, in both currencies. Decimal strings. |
| `priceInclTax` / `basePriceInclTax` | string | Unit price including tax, in both currencies. |
| `productId` | integer | The catalog product the line was created from. |
| `productType` | string | The product's **model class**, e.g. `Webkul\Product\Models\Product` — the polymorphic type copied from the order line, not the product type. |
| `additional` | array | The opaque JSON the order line carried, copied through — commonly `product_id`, `quantity`, `locale` and `is_buy_now`, plus selected options on a configurable or booking product. |
| `createdAt` / `updatedAt` | string | ISO 8601 timestamps. |
| `shipment` | string | IRI of the parcel this line travelled in, e.g. `/api/shop/customer-order-shipments/1`. |

`shipment` is the only relation on the record, and it arrives as an IRI rather than a nested object. Take the numeric id from the end of it and call [Get a Shipment of the Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipment) for the carrier and tracking number.

The line names neither its order nor its order line: there is no `orderId` and no `orderItemId` in the declared field set, and the shipment it points at carries no order reference either. To relate a shipped line back to an order, keep the context from [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order), which embeds shipments and their lines under the order itself.

## What a 404 Means

A `404` from this endpoint covers two cases, and deliberately does not distinguish them:

- no shipped line carries this id
- a line carries it, but it belongs to a shipment on someone else's order

The lookup reaches the line through its shipment and that shipment's order, and requires the authenticated customer's id on that order, so a foreign line does not resolve. Answering `404` rather than `403` is what stops the endpoint confirming that a given id exists — the ids are sequential integers, so the distinction would otherwise leak the store's fulfilment volume.

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Shipment item with ID \"999999\" not found or does not belong to this customer"
}
```

The `detail` names both possibilities in one sentence; do not show it to a shopper verbatim.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | The shipped line. |
| `401` | The `X-STOREFRONT-KEY` header is missing (`missing_key`), or the customer token is present but invalid or expired. |
| `403` | The storefront key is invalid or inactive (`invalid_key`), or no customer token was sent — `detail` *"Unauthenticated. Please login to perform this action"*. |
| `404` | No such shipped line, or it belongs to another customer. |

A token that is present but no longer valid is rejected by the middleware with `401`; no token at all reaches the provider, which raises `403`. Both mean "sign in again".

The operation declares no `429`, but the per-customer request throttle and the storefront key's own limit both apply. See [Rate Limiting](/api/rate-limiting).

## Use Cases

- **Resolving a shipment's `items`** — a shipment lists its lines as IRIs, and this endpoint turns one of them into a name, SKU and quantity.
- **A line-level detail panel** — a "what exactly shipped" drawer on a parcel, where the shipped quantity and the tax-inclusive unit price matter.
- **Reorder from a delivered line** — `productId` and `sku` address the catalog directly.

## Best Practices

- **Prefer one call over many.** If the UI needs every line of a parcel, the order endpoint already embeds them; fetching each IRI separately multiplies requests against the per-customer throttle for no new data.
- **Never build the id.** Take it from an `items` IRI or a list row; constructing ids is an enumeration attempt that answers `404` every time.
- **Parse the money before doing arithmetic.** Every price and total is a decimal string here, unlike the numbers the customer-order endpoints return.
- **Do not read `productType` as the product type.** It is a class name; `simple` or `configurable` lives on the order line's `type`.

## Related Resources

- [List the Customer's Shipped Items](/api/rest-api/shop/customer-orders/get-customer-order-shipment-items) — every shipped line, newest first
- [Get a Shipment of the Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipment) — the parcel this line's `shipment` IRI addresses
- [List Shipments for the Authenticated Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipments) — the parcels, with the `order_id` and `status` filters
- [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order) — the order with its shipments and their lines embedded
- [Get a Shipped Item of the Customer](/api/graphql-api/shop/queries/get-customer-order-shipment-item) — the GraphQL form of this read, which returns `shipment` as a nested object
