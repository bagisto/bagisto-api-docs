---
outline: false
examples:
  - id: get-customer-order-shipment-item
    title: Get One Shipped Item
    description: Read a single shipped item of the authenticated customer, with its money fields and parent shipment.
    query: |
      query shopAccountShipmentItem($id: ID!) {
        customerOrderShipmentItem(id: $id) {
          id
          _id
          sku
          name
          description
          qty
          weight
          productId
          productType
          price
          total
          basePrice
          baseTotal
          priceInclTax
          basePriceInclTax
          additional
          createdAt
          updatedAt
          shipment {
            _id
            status
            trackNumber
            carrierTitle
            shippingNumber
            totalQty
          }
        }
      }
    variables: |
      {
        "id": "/api/shop/customer-order-shipment-items/1"
      }
    response: |
      {
        "data": {
          "customerOrderShipmentItem": {
            "id": "/api/shop/customer-order-shipment-items/1",
            "_id": 1,
            "sku": "ACME-DRAWBAG-001",
            "name": "Acme Drawstring Bag",
            "description": "Lightweight drawstring bag, 12 litres.",
            "qty": 2,
            "weight": 0.5,
            "productId": 31,
            "productType": "simple",
            "price": "24.9900",
            "total": "49.9800",
            "basePrice": "24.9900",
            "baseTotal": "49.9800",
            "priceInclTax": "27.4890",
            "basePriceInclTax": "27.4890",
            "additional": {
              "locale": "en",
              "quantity": 2,
              "is_buy_now": "0",
              "product_id": "31"
            },
            "createdAt": "2025-01-20T14:30:00+00:00",
            "updatedAt": "2025-01-20T14:30:00+00:00",
            "shipment": {
              "_id": 5,
              "status": "shipped",
              "trackNumber": "794698949845",
              "carrierTitle": "FedEx",
              "shippingNumber": "SH-005",
              "totalQty": 2
            }
          }
        }
      }
    commonErrors:
      - error: UNAUTHENTICATED
        cause: Missing or invalid customer Bearer token
        solution: Log in and provide a valid customer authentication token
      - error: Shipment item not found
        cause: No such item, or the item belongs to another customer's shipment
        solution: Use an item ID the customerOrderShipmentItems collection returned
      - error: Invalid ID format
        cause: The id is neither a numeric ID nor a shipment-item IRI
        solution: Pass `1` or `/api/shop/customer-order-shipment-items/1`
---

# Get a Shipped Item of the Customer

## About

The `customerOrderShipmentItem` query returns one shipped line item belonging to the **authenticated
customer** — a single product in a single shipment, with the quantity that went out, what it was
charged at, and the shipment it travelled in. Use it for a detail view a shopper opened from a
shipment or from their "what has shipped" feed.

Access is scoped through shipment and order to the signed-in customer. An item of another customer's
shipment answers exactly as an unknown ID does, **"Shipment item not found"**, so IDs cannot be
walked to discover other people's orders.

For every item of one shipment, read the shipment instead —
[Get a Shipment of the Customer](/api/graphql-api/shop/queries/get-customer-order-shipment) carries
its own `items` connection and saves a request per line.

## Authentication

This query requires customer authentication — send the storefront key **and** a customer Bearer
token:

```
Authorization: Bearer <accessToken>
X-STOREFRONT-KEY: <storefrontKey>
```

Obtain the token with [Customer Login](/api/graphql-api/shop/mutations/customer-login); see the
[Authentication](/api/graphql-api/authentication) page for the full model. Without a customer token
the query fails with **"Unauthenticated. Please login to perform this action"**.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `ID!` | ✅ Yes | Identifier of the shipped item — the numeric ID (`1`) or the IRI form (`/api/shop/customer-order-shipment-items/1`). |

Both forms are accepted, as described on the [Identifiers](/api/graphql-api/identifiers) page. An
unknown ID is reported as an error, not as `null`.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI of the shipped item, e.g. `/api/shop/customer-order-shipment-items/1`. |
| `_id` | `Int!` | Numeric shipped-item ID. |
| `sku` | `String` | SKU as it was shipped. |
| `name` | `String` | Product name as it was shipped. |
| `description` | `String` | Item description captured on the order. |
| `qty` | `Int` | Quantity that went out in this shipment. |
| `weight` | `Float` | Weight of the shipped quantity. |
| `productId` | `Int` | Numeric ID of the product shipped. |
| `productType` | `String` | Product type, e.g. `simple`, `configurable`, `bundle`. |
| `price` | `String` | Unit price in the order's currency, as a decimal string. |
| `total` | `String` | Line total in the order's currency. |
| `basePrice` | `String` | Unit price in the store's base currency. |
| `baseTotal` | `String` | Line total in the store's base currency. |
| `priceInclTax` | `String!` | Unit price including tax, in the order's currency. |
| `basePriceInclTax` | `String!` | Unit price including tax, in the base currency. |
| `additional` | `Iterable` | Opaque JSON copied from the order item — see below. |
| `createdAt` | `String` | When the item was added to its shipment. |
| `updatedAt` | `String` | When the item last changed. |
| `shipment` | `CustomerOrderShipment` | The shipment this item travelled in, with its status, carrier and tracking number. |

Every money field here is a **`String`**, not a number: the API serves the stored decimal, so compare
and format the strings rather than relying on a numeric type. `weight` is a `Float`.

There is no order field on this type. Reach the order through
`shipment` — [Get a Shipment of the Customer](/api/graphql-api/shop/queries/get-customer-order-shipment)
describes what the shipment itself carries.

### The `additional` Field

`additional` is an `Iterable` — opaque JSON, so select it as a plain field and never put a selection
set on it. It is a copy of the order item's own `additional` payload, captured when the order was
placed: `product_id`, `quantity`, `locale` and `is_buy_now` on every item, plus `attributes` for a
configurable or booking product, `booking` for a reserved slot, and `cart_id` for a line placed from
a cart.
[Get Customer Order](/api/graphql-api/shop/queries/get-customer-order) documents the same payload per
product type, with worked examples.

## Error Handling

### Item Not Found, or Not the Customer's

```json
{
  "errors": [
    {
      "message": "Shipment item not found",
      "path": ["customerOrderShipmentItem"]
    }
  ]
}
```

An item of another customer's shipment gives this answer too — the two cases are not
distinguishable, by design.

### Unauthenticated Request

```json
{
  "errors": [
    {
      "message": "Unauthenticated. Please login to perform this action",
      "path": ["customerOrderShipmentItem"]
    }
  ]
}
```

### Invalid Identifier

```json
{
  "errors": [
    {
      "message": "Invalid ID format. Expected IRI format like \"/api/shop/customer-order-shipment-items/1\" or numeric ID",
      "path": ["customerOrderShipmentItem"]
    }
  ]
}
```

### Missing Identifier

An empty `id` is refused before the lookup runs, with **"Shipment item ID is required"**.

## Related Resources

- [List the Customer's Shipped Items](/api/graphql-api/shop/queries/get-customer-order-shipment-items) — the collection this item comes from, paginated forward only
- [Get a Shipment of the Customer](/api/graphql-api/shop/queries/get-customer-order-shipment) — the parent shipment, with tracking and all of its items
- [Get Customer Order Shipments](/api/graphql-api/shop/queries/get-customer-order-shipments) — every shipment of the customer's orders
- [Get Customer Order](/api/graphql-api/shop/queries/get-customer-order) — the order behind the shipment, and the `additional` payload per product type
- [Customer Login](/api/graphql-api/shop/mutations/customer-login) — how the Bearer token is issued
- [Identifiers](/api/graphql-api/identifiers) — numeric ID versus IRI
