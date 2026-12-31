---
outline: false
apiType: rest
---

# Customer Orders

The Customer Orders menu is the signed-in shopper's order history — the orders they placed, the shipments dispatched for those orders, and the lines inside each shipment. Every endpoint is scoped to the authenticated customer, who can only ever read their own records.

## Authentication

All Customer Order endpoints require an authenticated **customer** — provide the storefront key and a customer Bearer token. See the [Authentication](/api/rest-api/authentication) page for how to obtain and send them.

## Three levels of the same history

| Level | What a row is | Collection |
|-------|---------------|------------|
| Orders | One placed order, with its items and totals | `GET /api/shop/customer-orders` |
| Shipments | One parcel dispatched for an order | `GET /api/shop/customer-order-shipments` |
| Shipped items | One line inside a parcel | `GET /api/shop/customer-order-shipment-items` |

A shipment's `items` come back as path references such as `/api/shop/customer-order-shipment-items/1` rather than as nested objects, so the single shipped-item endpoint is what resolves them. The two single-record endpoints return the same field set as a row of their collection — they are the addressable form of that row, not a fuller view of it.

## Operations in this menu

| Operation | Method & Path | Description |
|-----------|---------------|-------------|
| [List the Customer's Orders](/api/rest-api/shop/customer-orders/get-customer-orders) | `GET /api/shop/customer-orders` | The customer's orders, newest first. |
| [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order) | `GET /api/shop/customer-orders/{id}` | A single order with its detail. |
| [List Shipments for the Authenticated Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipments) | `GET /api/shop/customer-order-shipments` | The shipments of the customer's orders. |
| [Get a Shipment of the Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipment) | `GET /api/shop/customer-order-shipments/{id}` | A single shipment. |
| [List the Customer's Shipped Items](/api/rest-api/shop/customer-orders/get-customer-order-shipment-items) | `GET /api/shop/customer-order-shipment-items` | The shipped lines across every shipment. |
| [Get a Shipped Item of the Customer](/api/rest-api/shop/customer-orders/get-customer-order-shipment-item) | `GET /api/shop/customer-order-shipment-items/{id}` | A single shipped line. |

Two further operations on this menu have no page of their own yet: `POST /api/shop/customer-orders/{id}/cancel` and `POST /api/shop/customer-orders/{id}/reorder`.

Invoices are a separate menu — see [Customer Invoices](/api/rest-api/shop/customer-invoices/get-customer-invoices).
