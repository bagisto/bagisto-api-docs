---
outline: false
examples:
  - id: get-customer-order-shipments-basic
    title: Get Customer Order Shipments by Order ID
    description: Retrieve all shipments for a specific customer order with tracking details and line items.
    query: |
      query getOrderShipments {
        customerOrderShipments(orderId: 3) {
          edges {
            node {
              id
              _id
              status
              trackNumber
              carrierTitle
              totalQty
              createdAt
              items {
                edges {
                  node {
                    id
                    name
                    sku
                    qty
                  }
                }
              }
              shippingNumber 
            }
          }
          totalCount
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "customerOrderShipments": {
            "edges": [
              {
                "node": {
                  "id": "/api/shop/customer-order-shipments/1",
                  "_id": 1,
                  "status": "shipped",
                  "trackNumber": "794698949845",
                  "carrierTitle": "FedEx",
                  "totalQty": 2,
                  "createdAt": "2025-01-20T14:30:00+00:00",
                  "items": {
                    "edges": [
                      {
                        "node": {
                          "id": "/api/shop/customer-order-shipment-items/1",
                          "name": "Acme Drawstring Bag",
                          "sku": "ACME-DRAWBAG-001",
                          "qty": 2
                        }
                      }
                    ]
                  },
                  "shippingNumber": "SH-001"
                }
              }
            ],
            "totalCount": 1
          }
        }
      }
    commonErrors:
      - error: UNAUTHENTICATED
        cause: Missing or invalid Bearer token
        solution: Login and provide a valid customer authentication token
      - error: Empty list (no error)
        cause: The orderId matches no order of this customer — it does not exist, or it belongs to another customer, or it has no shipment in the given status
        solution: Take the order id from the customer's own order list

---

# List Shipments for the Authenticated Customer

## About

The `customerOrderShipments` query retrieves the shipments of the authenticated customer's orders, newest first — narrowed to one order with `orderId`, and to one state with `status`. Customers can only access shipments from their own orders — an `orderId` that belongs to another customer narrows the list to nothing, so the query answers an empty list rather than a refusal. Use this query to:

- Display shipment tracking information
- Show shipped items and quantities
- Track shipping status and carrier details
- View tracking numbers and shipping numbers
- Display shipment creation timestamps
- Show item-level shipment details

## Authentication

This query requires customer authentication:

- **Authenticated customers**: Provide a valid customer authentication token in the `Authorization` header. Obtain this token via the [Customer Login API](/api/graphql-api/shop/mutations/customer-login).

```
Authorization: Bearer <accessToken>
X-STOREFRONT-KEY: <storefrontKey>
```

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `orderId` | `Int` | ❌ No | Filter shipments by order ID. Omit it to list the shipments of every order the customer has placed. |
| `status` | `String` | ❌ No | Filter by shipment status: `pending`, `shipped` or `canceled`. |
| `first` | `Int` | ❌ No | Number of items to return from the start (after `after` when given). Defaults to 10, capped at 50. |
| `after` | `String` | ❌ No | Cursor for forward pagination. Use `endCursor` from the previous response. |
| `last` | `Int` | ❌ No | Number of items to return from the end. Defaults to 10, capped at 50. |
| `before` | `String` | ❌ No | Cursor for backward pagination. Use `startCursor` from the previous response. |

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier of the shipment. |
| `_id` | `ID!` | Numeric shipment ID. |
| `status` | `String!` | Shipment status: `pending`, `shipped`, `delivered`, `cancelled`. |
| `trackNumber` | `String` | Carrier tracking number. |
| `carrierTitle` | `String` | Carrier name (e.g. `FedEx`, `UPS`, `Standard Post`). |
| `totalQty` | `Int!` | Total quantity of items in the shipment. |
| `createdAt` | `DateTime!` | Shipment creation timestamp. |
| `items` | `CustomerOrderShipmentItemCursorConnection` | Paginated list of shipment line items. |
| `items.edges.node.id` | `ID!` | IRI identifier of the shipment item. |
| `items.edges.node.name` | `String` | Product name in the shipment. |
| `items.edges.node.sku` | `String` | Product SKU. |
| `items.edges.node.qty` | `Int` | Quantity shipped. |
| `shippingNumber` | `String` | Unique shipping number for the shipment. |
| `totalCount` | `Int!` | Total number of shipments for the order. |

## Error Handling

### Order Not Found

```json
{
  "errors": [
    {
      "message": "Customer order with ID \"999\" not found.",
      "locations": [{ "line": 2, "column": 3 }],
      "path": ["customerOrderShipments"]
    }
  ]
}
```

### Unauthenticated Request

```json
{
  "errors": [
    {
      "message": "Customer is not logged in.",
      "locations": [{ "line": 2, "column": 3 }],
      "path": ["customerOrderShipments"]
    }
  ]
}
```

### Invalid Order ID

```json
{
  "errors": [
    {
      "message": "Invalid order ID provided.",
      "locations": [{ "line": 2, "column": 3 }],
      "path": ["customerOrderShipments"]
    }
  ]
}
```

## Use Cases

- Display shipment tracking page in customer account
- Show tracking numbers and carrier information
- Display shipped items and quantities
- Track shipment status and delivery progress
- Build shipment history timeline
- Show carrier-specific tracking links

## Notes

- **Customer isolation:** A customer can only view shipments from their own orders. Requesting shipments for another customer's order returns an empty list, not a refusal, because `orderId` is a filter and not a lookup.
- **Read-only:** Only `GET` operations are available. Shipments cannot be modified through this API.
- **Tracking information:** Tracking numbers are only available for shipments with carrier information.
- **Item-level details:** Each shipment item includes SKU and quantity information for order fulfillment tracking.

## Related Resources

- [Get Customer Order](/api/graphql-api/shop/queries/get-customer-order) — Query a specific order with shipment summary
- [Get All Customer Orders](/api/graphql-api/shop/queries/get-customer-orders) — Query all customer orders
- [Get Customer Profile](/api/graphql-api/shop/queries/get-customer-profile) — Query customer profile
