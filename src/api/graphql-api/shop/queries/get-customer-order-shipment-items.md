---
outline: false
examples:
  - id: list-customer-order-shipment-items
    title: List the First Page of Shipped Items
    description: Read the newest shipped items of the authenticated customer, with the shipment each one travelled in.
    query: |
      query shopAccountShipmentItems($first: Int) {
        customerOrderShipmentItems(first: $first) {
          totalCount
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            cursor
            node {
              id
              _id
              sku
              name
              qty
              weight
              price
              total
              priceInclTax
              shipment {
                _id
                status
                trackNumber
                carrierTitle
              }
            }
          }
        }
      }
    variables: |
      {
        "first": 2
      }
    response: |
      {
        "data": {
          "customerOrderShipmentItems": {
            "totalCount": 7,
            "pageInfo": {
              "hasNextPage": true,
              "endCursor": "MQ=="
            },
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "id": "/api/shop/customer-order-shipment-items/12",
                  "_id": 12,
                  "sku": "ACME-TRAILCAP-002",
                  "name": "Acme Trail Cap",
                  "qty": 1,
                  "weight": 0.2,
                  "price": "19.9900",
                  "total": "19.9900",
                  "priceInclTax": "19.9900",
                  "shipment": {
                    "_id": 9,
                    "status": "shipped",
                    "trackNumber": "794698949845",
                    "carrierTitle": "FedEx"
                  }
                }
              },
              {
                "cursor": "MQ==",
                "node": {
                  "id": "/api/shop/customer-order-shipment-items/11",
                  "_id": 11,
                  "sku": "ACME-JACKET-014",
                  "name": "Acme Insulated Jacket",
                  "qty": 1,
                  "weight": 1.1,
                  "price": "129.0000",
                  "total": "129.0000",
                  "priceInclTax": "129.0000",
                  "shipment": {
                    "_id": 9,
                    "status": "shipped",
                    "trackNumber": "794698949845",
                    "carrierTitle": "FedEx"
                  }
                }
              }
            ]
          }
        }
      }
    commonErrors:
      - error: UNAUTHENTICATED
        cause: Missing or invalid customer Bearer token
        solution: Log in and provide a valid customer authentication token
      - error: invalid_key
        cause: Missing, unknown or inactive storefront key
        solution: Send a valid `X-STOREFRONT-KEY` header on every operation
  - id: list-customer-order-shipment-items-next-page
    title: Read the Next Page of Shipped Items
    description: Page forward with the previous page's endCursor and read the per-item additional data.
    query: |
      query shopAccountShipmentItemsPage($first: Int, $after: String) {
        customerOrderShipmentItems(first: $first, after: $after) {
          totalCount
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            cursor
            node {
              _id
              sku
              name
              qty
              productId
              productType
              additional
            }
          }
        }
      }
    variables: |
      {
        "first": 2,
        "after": "MQ=="
      }
    response: |
      {
        "data": {
          "customerOrderShipmentItems": {
            "totalCount": 7,
            "pageInfo": {
              "hasNextPage": true,
              "endCursor": "Mw=="
            },
            "edges": [
              {
                "cursor": "Mg==",
                "node": {
                  "_id": 10,
                  "sku": "ACME-CAMPMUG-003",
                  "name": "Acme Camp Mug",
                  "qty": 2,
                  "productId": 31,
                  "productType": "simple",
                  "additional": {
                    "locale": "en",
                    "quantity": 2,
                    "is_buy_now": "0",
                    "product_id": "31"
                  }
                }
              },
              {
                "cursor": "Mw==",
                "node": {
                  "_id": 9,
                  "sku": "ACME-RAINSHELL-M-BLUE",
                  "name": "Acme Rain Shell",
                  "qty": 1,
                  "productId": 22,
                  "productType": "configurable",
                  "additional": {
                    "locale": "en",
                    "quantity": 1,
                    "attributes": [
                      { "option_id": "2", "option_label": "Blue", "attribute_name": "Color" },
                      { "option_id": "7", "option_label": "M", "attribute_name": "Size" }
                    ],
                    "is_buy_now": "0",
                    "product_id": "22"
                  }
                }
              }
            ]
          }
        }
      }
    commonErrors:
      - error: UNAUTHENTICATED
        cause: Missing or invalid customer Bearer token
        solution: Log in and provide a valid customer authentication token
---

# List the Customer's Shipped Items

## About

The `customerOrderShipmentItems` query returns the shipped line items of the **authenticated
customer**, across every shipment of every order they placed, newest first. It is the flat view of
what has physically left the warehouse: each row is one product in one shipment, with the quantity
that went out in it and the shipment it travelled in.

Use it for a "what has shipped" feed in the account area, or to answer "has this SKU shipped yet"
without walking each order. When the question is about one shipment, read that shipment instead —
[Get a Shipment of the Customer](/api/graphql-api/shop/queries/get-customer-order-shipment) carries
its own `items` connection, already scoped to that shipment.

The collection is scoped to the signed-in customer through shipment and order, so another customer's
items are not in it and cannot be reached by guessing an ID.

## Pagination Is Forward Only

This connection does **not** behave like the other cursor connections in the Shop API:

- `first` — default **30**, clamped between **1** and **50**. A `first` of `0` is raised to 1 rather than returning an empty page.
- `after` — the cursor to continue from, normally the previous page's `endCursor`.
- `last` and `before` — **accepted by the schema and ignored**. Sending them does not walk backwards; the query answers with the first page as though neither were there.

So page in one direction only: request `first`, keep `pageInfo.endCursor`, and pass it as `after`
for the next page until `hasNextPage` is `false`. The [Pagination](/api/graphql-api/pagination) guide
describes the general contract; this field is the exception to its backward half.

## Authentication

This query requires customer authentication — send the storefront key **and** a customer Bearer
token:

```
Authorization: Bearer <accessToken>
X-STOREFRONT-KEY: <storefrontKey>
```

Obtain the token with [Customer Login](/api/graphql-api/shop/mutations/customer-login); see the
[Authentication](/api/graphql-api/authentication) page for the full model. Without a customer token
the query fails with **"Unauthenticated. Please login to perform this action"** — a guest has no
shipped items to read.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `first` | `Int` | ❌ No | Number of items to return. Defaults to 30; values are clamped to 1–50. |
| `after` | `String` | ❌ No | Cursor to continue from — the previous page's `endCursor`. |
| `last` | `Int` | ❌ No | Declared by the schema but ignored by this query. |
| `before` | `String` | ❌ No | Declared by the schema but ignored by this query. |

There is no filter argument: the collection cannot be narrowed to one order, one shipment or one
SKU. Filter in the client on the `shipment` of each node, or read the shipment directly.

## Possible Returns

`customerOrderShipmentItems` returns a `CustomerOrderShipmentItemCursorConnection`, so the rows sit
behind `edges { node { … } }` — the connection itself declares only `edges`, `pageInfo` and
`totalCount`.

| Field | Type | Description |
|-------|------|-------------|
| `totalCount` | `Int!` | Number of shipped items the customer has in all, not just on this page. |
| `pageInfo.hasNextPage` | `Boolean!` | Whether another page follows. |
| `pageInfo.endCursor` | `String` | Cursor of the last edge — pass it as `after`. |
| `pageInfo.hasPreviousPage` | `Boolean!` | Declared, but of no use here: the query never walks backwards. |
| `pageInfo.startCursor` | `String` | Cursor of the first edge on this page. |
| `edges.cursor` | `String!` | Cursor of this edge. |
| `edges.node.id` | `ID!` | IRI of the shipped item, e.g. `/api/shop/customer-order-shipment-items/12`. |
| `edges.node._id` | `Int!` | Numeric shipped-item ID. |
| `edges.node.sku` | `String` | SKU as it was shipped. |
| `edges.node.name` | `String` | Product name as it was shipped. |
| `edges.node.description` | `String` | Item description captured on the order. |
| `edges.node.qty` | `Int` | Quantity that went out in this shipment. |
| `edges.node.weight` | `Float` | Weight of the shipped quantity. |
| `edges.node.productId` | `Int` | Numeric ID of the product shipped. |
| `edges.node.productType` | `String` | Product type, e.g. `simple`, `configurable`, `bundle`. |
| `edges.node.price` | `String` | Unit price in the order's currency, as a decimal string. |
| `edges.node.total` | `String` | Line total in the order's currency. |
| `edges.node.basePrice` | `String` | Unit price in the store's base currency. |
| `edges.node.baseTotal` | `String` | Line total in the store's base currency. |
| `edges.node.priceInclTax` | `String!` | Unit price including tax, in the order's currency. |
| `edges.node.basePriceInclTax` | `String!` | Unit price including tax, in the base currency. |
| `edges.node.additional` | `Iterable` | Opaque JSON copied from the order item — see below. |
| `edges.node.createdAt` | `String` | When the item was added to its shipment. |
| `edges.node.updatedAt` | `String` | When the item last changed. |
| `edges.node.shipment` | `CustomerOrderShipment` | The shipment this item travelled in. |

Every money field on this type is a **`String`**, not a number — compare and format them as decimal
strings. `weight` is the one numeric money-adjacent field, a `Float`.

### The `additional` Field

`additional` is an `Iterable` — opaque JSON, so select it as a plain field and never put a selection
set on it. It is a copy of the order item's own `additional` payload, captured when the order was
placed, and its shape depends on the product type:

| Key | Appears for | What it carries |
|---|---|---|
| `product_id` | every item | The product the line was created from, as a string |
| `quantity` | every item | The quantity ordered on the line |
| `locale` | every item | The locale the shopper was browsing in |
| `is_buy_now` | every item | `"1"` when the line came from a buy-now click |
| `attributes` | configurable, booking | Each selected attribute, with `attribute_name`, `option_id` and `option_label` |
| `booking` | booking products | The reserved date and slot |
| `cart_id` | items placed from a cart | The cart the line came from |

[Get Customer Order](/api/graphql-api/shop/queries/get-customer-order) documents the same payload per
product type in detail, with worked examples for configurable, booking, bundle and downloadable
products.

## Error Handling

### Unauthenticated Request

```json
{
  "errors": [
    {
      "message": "Unauthenticated. Please login to perform this action",
      "path": ["customerOrderShipmentItems"]
    }
  ]
}
```

## Related Resources

- [Get a Shipped Item of the Customer](/api/graphql-api/shop/queries/get-customer-order-shipment-item) — one shipped item by ID or IRI
- [Get a Shipment of the Customer](/api/graphql-api/shop/queries/get-customer-order-shipment) — the parent shipment, with tracking and its own items connection
- [Get Customer Order Shipments](/api/graphql-api/shop/queries/get-customer-order-shipments) — every shipment of the customer's orders
- [Get Customer Order](/api/graphql-api/shop/queries/get-customer-order) — the order behind a shipment, and the `additional` payload per product type
- [Get All Customer Orders](/api/graphql-api/shop/queries/get-customer-orders) — the customer's order history
- [Customer Login](/api/graphql-api/shop/mutations/customer-login) — how the Bearer token is issued
