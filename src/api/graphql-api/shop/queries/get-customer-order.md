---
outline: false
examples:
  - id: get-customer-order-basic
    title: Get Single Customer Order
    description: Retrieve details of a specific customer order by its IRI identifier.
    query: |
      query GetCustomerOrder {
        customerOrder(id: "/api/shop/customer-orders/1") { 
          incrementId
          status
          channelName
          customerEmail
          customerFirstName
          customerLastName
          shippingMethod
          shippingTitle
          couponCode
          totalItemCount
          totalQtyOrdered
          grandTotal
          baseGrandTotal
          grandTotalInvoiced
          grandTotalRefunded
          subTotal
          baseSubTotal
          taxAmount
          baseTaxAmount
          discountAmount
          baseDiscountAmount
          shippingAmount
          baseShippingAmount
          baseCurrencyCode
          channelCurrencyCode
          orderCurrencyCode
          items {
            edges {
              node {
                id
                sku
                name
                additional
                qtyOrdered
                qtyShipped
                qtyInvoiced
                qtyCanceled
                qtyRefunded
              }
            }
          }
          addresses {
            edges {
              node {
                id
                _id
                addressType
                parentAddressId
                customerId
                cartId
                orderId
                name
                firstName
                lastName
                companyName
                address
                city
                state
                country
                postcode
                useForShipping
                email
                phone
                gender
                vatId
                defaultAddress
                createdAt
                updatedAt
              }
            }
          }
          createdAt
          updatedAt
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "customerOrder": {
            "incrementId": "1",
            "status": "pending",
            "channelName": "Default",
            "customerEmail": "customer@example.com",
            "customerFirstName": "John",
            "customerLastName": "Doe",
            "shippingMethod": "flatrate_flatrate",
            "shippingTitle": "Flat Rate - Flat Rate",
            "couponCode": null,
            "totalItemCount": 1,
            "totalQtyOrdered": 2,
            "grandTotal": 150,
            "baseGrandTotal": 150,
            "grandTotalInvoiced": 150,
            "grandTotalRefunded": 0,
            "subTotal": 140,
            "baseSubTotal": 140,
            "taxAmount": 0,
            "baseTaxAmount": 0,
            "discountAmount": 0,
            "baseDiscountAmount": 0,
            "shippingAmount": 10,
            "baseShippingAmount": 10,
            "baseCurrencyCode": "USD",
            "channelCurrencyCode": "USD",
            "orderCurrencyCode": "USD",
            "items": {
              "edges": [
                {
                  "node": {
                    "id": "/api/shop/customer-order-items/1",
                    "sku": "ACME-DRAWBAG-001",
                    "name": "Acme Drawstring Bag",
                    "additional": "{\"locale\": \"en\", \"quantity\": 2, \"attributes\": [{\"option_id\": \"2\", \"option_label\": \"Blue\", \"attribute_name\": \"Color\"}, {\"option_id\": \"7\", \"option_label\": \"M\", \"attribute_name\": \"Size\"}], \"is_buy_now\": \"0\", \"product_id\": \"22\"}",
                    "qtyOrdered": 2,
                    "qtyShipped": 0,
                    "qtyInvoiced": 2,
                    "qtyCanceled": 0,
                    "qtyRefunded": 0
                  }
                }
              ]
            },
            "addresses": {
              "edges": [
                {
                  "node": {
                    "id": "/api/shop/customer-addresses/1",
                    "_id": 1,
                    "addressType": "billing",
                    "parentAddressId": null,
                    "customerId": 1,
                    "cartId": null,
                    "orderId": 5,
                    "name": "John Doe",
                    "firstName": "John",
                    "lastName": "Doe",
                    "companyName": "Acme Corp",
                    "address": "123 Main St",
                    "city": "New York",
                    "state": "NY",
                    "country": "US",
                    "postcode": "10001",
                    "useForShipping": true,
                    "email": "john@example.com",
                    "phone": "+1234567890",
                    "gender": "male",
                    "vatId": null,
                    "defaultAddress": true,
                    "createdAt": "2025-01-10T08:15:00+00:00",
                    "updatedAt": "2025-01-15T10:30:00+00:00"
                  }
                }
              ]
            },
            "createdAt": "2025-01-15T10:30:00+00:00",
            "updatedAt": "2025-01-15T10:30:00+00:00"
          }
        }
      }
    commonErrors:
      - error: UNAUTHENTICATED
        cause: Missing or invalid Bearer token
        solution: Login and provide a valid customer authentication token
      - error: NOT_FOUND
        cause: Order with specified ID does not exist
        solution: Verify the order ID and ensure it belongs to the authenticated customer
      - error: You are not authorized to access this resource.
        cause: The record belongs to another customer
        solution: Use an id from this customer's own list
      - error: MISSING_ID
        cause: Order ID not provided
        solution: Provide a valid order IRI identifier

  - id: get-customer-order-with-shipments
    title: Get Customer Order with Shipments
    description: Retrieve customer order details including shipment information and tracking details.
    query: |
      query getCustomerOrder {
        customerOrder(id: "/api/shop/customer-orders/3") {
          _id
          incrementId
          status
          shipments {
            edges {
              node {
                _id
                status
                totalQty
                totalWeight
                carrierCode
                carrierTitle
                trackNumber
                emailSent
                shippingNumber 
                createdAt
                items {
                  edges {
                    node {
                      _id
                      sku
                      name
                      qty
                      weight
                    }
                  }
                }
              }
            }
            pageInfo {
              endCursor
              startCursor
              hasNextPage
              hasPreviousPage
            }
            totalCount
          }
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "customerOrder": {
            "_id": 3,
            "incrementId": "3",
            "status": "shipped",
            "shipments": {
              "edges": [
                {
                  "node": {
                    "_id": 1,
                    "status": "shipped",
                    "totalQty": 2,
                    "totalWeight": 5.5,
                    "carrierCode": "fedex",
                    "carrierTitle": "FedEx",
                    "trackNumber": "794698949845",
                    "emailSent": true,
                    "shippingNumber": "SH-001",
                    "createdAt": "2025-01-20T14:30:00+00:00",
                    "items": {
                      "edges": [
                        {
                          "node": {
                            "_id": 1,
                            "sku": "ACME-DRAWBAG-001",
                            "name": "Acme Drawstring Bag",
                            "qty": 2,
                            "weight": 5.5
                          }
                        }
                      ]
                    }
                  }
                }
              ],
              "pageInfo": {
                "endCursor": "MQ==",
                "startCursor": "MQ==",
                "hasNextPage": false,
                "hasPreviousPage": false
              },
              "totalCount": 1
            }
          }
        }
      }
    commonErrors:
      - error: UNAUTHENTICATED
        cause: Missing or invalid Bearer token
        solution: Login and provide a valid customer authentication token
      - error: NOT_FOUND
        cause: Order with specified ID does not exist
        solution: Verify the order ID and ensure it belongs to the authenticated customer
      - error: You are not authorized to access this resource.
        cause: The record belongs to another customer
        solution: Use an id from this customer's own list

---

# Get an Order of the Customer

## About

The `customerOrder` query retrieves detailed information for a specific order by its IRI identifier. Customers can only access their own orders — requesting another customer's order is refused with the message `You are not authorized to access this resource.` A record that does not exist is a not-found error. Use this query to:

- Display detailed order information
- Show order summary with line items and totals
- Track order status and shipping details
- View applied coupons and discounts
- Display invoiced and refunded amounts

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
| `id` | `ID!` | ✅ Yes | The IRI identifier of the customer order (e.g. `/api/shop/customer-orders/1`). |

The lookup key is the order's IRI `id` (`/api/shop/customer-orders/{id}`), not the human-readable `incrementId` — passing an increment ID such as `"1000000123"` returns not found. The [`customerOrders`](/api/graphql-api/shop/queries/get-customer-orders) list returns both fields on every row, so read a row's `id` and feed it here; `incrementId` is display-only.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------| 
| `incrementId` | `String!` | Human-readable order number. |
| `status` | `String` | Order status: `pending`, `processing`, `completed`, `canceled`, `closed`, `fraud`. |
| `hasNonCancelableBooking` | `Boolean` | `true` when the order holds an item the customer may not cancel, such as a booking product sold without cancellation. It follows core's own rule, so an app can show the notice the storefront order page shows beside the disabled cancel button. |
| `channelName` | `String` | Channel the order was placed on. |
| `isGuest` | `Boolean` | Whether the order was placed as guest. |
| `customerEmail` | `String` | Customer email address. |
| `customerFirstName` | `String` | Customer first name. |
| `customerLastName` | `String` | Customer last name. |
| `shippingMethod` | `String` | Shipping method code. |
| `shippingTitle` | `String` | Shipping method display name. |
| `couponCode` | `String` | Applied coupon code. |
| `isGift` | `Boolean!` | Whether the order is a gift. |
| `totalItemCount` | `Int` | Number of distinct items. |
| `totalQtyOrdered` | `Int` | Total quantity ordered. |
| `grandTotal` | `Float` | Grand total. |
| `baseGrandTotal` | `Float` | Base grand total. |
| `grandTotalInvoiced` | `Float` | Grand total invoiced. |
| `baseGrandTotalInvoiced` | `Float` | Base grand total invoiced. |
| `grandTotalRefunded` | `Float` | Grand total refunded. |
| `baseGrandTotalRefunded` | `Float` | Base grand total refunded. |
| `subTotal` | `Float` | Sub total. |
| `baseSubTotal` | `Float` | Base sub total. |
| `taxAmount` | `Float` | Tax amount. |
| `baseTaxAmount` | `Float` | Base tax amount. |
| `discountAmount` | `Float` | Discount amount. |
| `baseDiscountAmount` | `Float` | Base discount amount. |
| `shippingAmount` | `Float` | Shipping amount. |
| `baseShippingAmount` | `Float` | Base shipping amount. |
| `baseCurrencyCode` | `String` | Base currency code. |
| `channelCurrencyCode` | `String` | Channel currency code. |
| `orderCurrencyCode` | `String` | Order currency code. |
| `items` | `CustomerOrderItemCursorConnection` | Paginated list of order line items. |
| `items.edges.node.id` | `ID!` | IRI identifier of the order item. |
| `items.edges.node.sku` | `String` | Product SKU. |
| `items.edges.node.name` | `String` | Product name at time of order. |
| `items.edges.node.additional` | `String` | JSON-encoded string containing additional details captured at order time — selected attributes (e.g. color, size), booking slots, event tickets, configurable options, etc. The structure varies by product type. |
| `items.edges.node.qtyOrdered` | `Int` | Quantity ordered. |
| `items.edges.node.qtyShipped` | `Int` | Quantity shipped. |
| `items.edges.node.qtyInvoiced` | `Int` | Quantity invoiced. |
| `items.edges.node.qtyCanceled` | `Int` | Quantity canceled. |
| `items.edges.node.qtyRefunded` | `Int` | Quantity refunded. |
| `addresses` | `CustomerOrderAddressCursorConnection` | Paginated list of order addresses. |
| `addresses.edges.node.id` | `ID!` | IRI identifier of the address. |
| `addresses.edges.node._id` | `Int!` | Internal address identifier. |
| `addresses.edges.node.addressType` | `String!` | Address type: `billing` or `shipping`. |
| `addresses.edges.node.parentAddressId` | `Int` | Parent address ID if applicable. |
| `addresses.edges.node.customerId` | `Int` | Associated customer ID. |
| `addresses.edges.node.cartId` | `Int` | Associated cart ID if applicable. |
| `addresses.edges.node.orderId` | `Int` | Associated order ID. |
| `addresses.edges.node.name` | `String` | Full name for the address. |
| `addresses.edges.node.firstName` | `String!` | First name. |
| `addresses.edges.node.lastName` | `String!` | Last name. |
| `addresses.edges.node.companyName` | `String` | Company name. |
| `addresses.edges.node.address` | `String!` | Street address. |
| `addresses.edges.node.city` | `String!` | City name. |
| `addresses.edges.node.state` | `String` | State/Province code. |
| `addresses.edges.node.country` | `String` | Country code. |
| `addresses.edges.node.postcode` | `String` | Postal code. |
| `addresses.edges.node.useForShipping` | `Boolean!` | Whether address is used for shipping. |
| `addresses.edges.node.email` | `String` | Email address. |
| `addresses.edges.node.phone` | `String` | Phone number. |
| `addresses.edges.node.gender` | `String` | Gender. |
| `addresses.edges.node.vatId` | `String` | VAT ID for the address. |
| `addresses.edges.node.defaultAddress` | `Boolean!` | Whether this is the default address. |
| `createdAt` | `String` | Order creation timestamp. |
| `updatedAt` | `String` | Order last update timestamp. |

## Order Item `additional` Field

The `additional` field on each order item is a JSON-encoded string that contains all the product-specific details captured at the moment of purchase. This is essential for displaying exactly what the customer selected on order confirmation, invoice, and order history pages. The structure of this field varies depending on the product type.

| Product Type | `additional` Contains |
|---|---|
| **Configurable** | Selected attributes (e.g. Color, Size) with `option_id`, `option_label`, and `attribute_name` |
| **Booking - Appointment / Default** | Booking date, slot range (e.g. "28 April, 2026 11:00 AM"), and time slot timestamps |
| **Booking - Rental** | Rental period (date_from, date_to) or hourly slot details |
| **Booking - Event** | Selected event ticket types and quantities |
| **Booking - Table** | Reservation date, slot, and booking note |
| **Downloadable** | Selected downloadable link IDs and titles |
| **Bundle** | Selected bundle option products and quantities |

### Example — Configurable Product

```json
{
  "locale": "en",
  "quantity": 2,
  "attributes": [
    { "option_id": "2", "option_label": "Blue", "attribute_name": "Color" },
    { "option_id": "7", "option_label": "M", "attribute_name": "Size" }
  ],
  "is_buy_now": "0",
  "product_id": "22"
}
```

### Example — Booking Appointment

```json
{
  "locale": "en",
  "booking": {
    "date": "2026-04-28",
    "slot": "1777354200-1777356900"
  },
  "cart_id": 5144,
  "quantity": 1,
  "attributes": [
    { "option_id": 0, "option_label": "28 April, 2026 11:00 AM", "attribute_name": "Booking From" },
    { "option_id": 0, "option_label": "28 April, 2026 11:45 AM", "attribute_name": "Booking Till" }
  ],
  "is_buy_now": "0",
  "product_id": "2509"
}
```

### Example — Booking Event

```json
{
  "locale": "en",
  "booking": {
    "qty": { "7": "1", "8": "1" },
    "slot": "1775457000-1777530600",
    "ticket_id": 7
  },
  "cart_id": 5141,
  "quantity": 1,
  "attributes": [
    { "option_id": 0, "option_label": "Standard Entry Ticket", "attribute_name": "Event Ticket" },
    { "option_id": 0, "option_label": "06 April, 2026", "attribute_name": "Event From" },
    { "option_id": 0, "option_label": "30 April, 2026", "attribute_name": "Event Till" }
  ],
  "is_buy_now": "0",
  "product_id": "2508"
}
```

Parse this field as JSON before use — read the `attributes` array to render the options the shopper selected, and the `booking` object for booking products.

## Error Handling

### Order Not Found

```json
{
  "errors": [
    {
      "message": "Customer order with ID \"999\" not found.",
      "locations": [{ "line": 2, "column": 3 }],
      "path": ["customerOrder"]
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
      "path": ["customerOrder"]
    }
  ]
}
```

## Use Cases

- Display detailed order page in customer account
- Show order summary with all financial details
- Track shipping method and status
- View applied coupons and discounts
- Display invoiced and refunded amounts for order history

## Notes

- **Customer isolation:** A customer can never see another customer's orders. Requesting another customer's order is refused with `You are not authorized to access this resource.`
- **Read-only:** Only `GET` operations are available. Orders cannot be modified through this API.
- **Channel scoping:** Orders are filtered by the customer's channel for multi-tenant isolation.

## Related Resources

- [Get All Customer Orders](/api/graphql-api/shop/queries/get-customer-orders) — Query all customer orders
- [Place Order](/api/graphql-api/shop/mutations/place-order) — Place a new order
- [Get Customer Profile](/api/graphql-api/shop/queries/get-customer-profile) — Query customer profile
