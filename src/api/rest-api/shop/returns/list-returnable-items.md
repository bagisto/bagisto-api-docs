---
outline: false
examples:
  - id: list-returnable-items
    title: List the Return-Eligible Items of One of the Customer's Orders
    description: List the return-eligible items of one of the authenticated customer's orders, with the quantity caps the store enforces.
    request: |
      GET /api/shop/returnable-items?order_id=45
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    response: |
      [
        {
          "orderItemId": 78,
          "productId": 1,
          "sku": "COASTALBREEZEMENSHOODIE",
          "name": "Coastal Breeze Men's Blue Zipper Hoodie",
          "type": "simple",
          "urlKey": "coastal-breeze-mens-blue-zipper-hoodie",
          "price": 100,
          "baseImageUrl": "https://example.com/storage/product/1/hoodie.webp",
          "qtyOrdered": 2,
          "currentQuantity": 2,
          "forReturnQuantity": 2,
          "forCancelQuantity": 0,
          "rmaQuantity": 0,
          "rmaReturnPeriod": 30
        }
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: No customer Bearer token was sent, or it is unknown, expired or revoked
        solution: Log in and provide a valid customer authentication token
      - error: 401 Unauthorized
        cause: Storefront key is missing or invalid
        solution: Provide a valid X-STOREFRONT-KEY header
      - error: 404 Not Found
        cause: The order does not exist
        solution: Only order IDs belonging to the logged-in customer can be queried
      - error: 403 Forbidden
        cause: The record belongs to another customer
        solution: Use an id from this customer's own list
---

# List the Return-Eligible Items of One of the Customer's Orders

List the items of one of the customer's orders that are **still eligible for return** — within their return window and not already fully returned or canceled. Each row carries the trusted quantity caps the store enforces when a return is raised (`forReturnQuantity`, `forCancelQuantity`, `currentQuantity`), so a client can present the correct maximum. Use these rows to pick the `orderItemId` and quantity for [`POST /api/shop/returns`](/api/rest-api/shop/returns/create-return).

## Endpoint

```
GET /api/shop/returnable-items
```

## Authentication

This endpoint requires an authenticated customer — send the storefront key and a customer Bearer token. See the [Authentication](/api/rest-api/authentication) page.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | Bearer token (customer login required) |

## Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `order_id` | integer | Yes | Id of the order to list returnable items for. Must belong to the authenticated customer. |

## Response Fields (200 OK)

The response is a plain JSON array. Each item is a returnable-item object.

| Field | Type | Description |
|-------|------|-------------|
| `orderItemId` | integer | Id of the order item (order line) — send this as `order_item_id` when raising a return. |
| `productId` | integer | Id of the product. |
| `sku` | string | Product SKU. |
| `name` | string | Product name. |
| `type` | string | Product type, e.g. `simple`. |
| `urlKey` | string | Product URL key. |
| `price` | number | Item price. |
| `baseImageUrl` | string | URL of the product's base image. |
| `qtyOrdered` | integer | Quantity originally ordered. |
| `currentQuantity` | integer | Quantity currently eligible to act on. |
| `forReturnQuantity` | integer | Maximum units that can be returned. |
| `forCancelQuantity` | integer | Maximum units that can be canceled. |
| `rmaQuantity` | integer | Units already placed into a return. |
| `rmaReturnPeriod` | integer | Return window in days. |
| `qtyShipped` | integer | Units shipped. |
| `qtyInvoiced` | integer | Units invoiced. |
| `qtyRefunded` | integer | Units refunded. |
| `qtyCanceled` | integer | Units canceled. |
| `orderStatus` | string | The status of the order the item belongs to. |

::: warning
`orderItemId` is the id of the **order line**, not of the product. Sending a `productId` as `order_item_id` when raising a return fails with `The selected item is not eligible for return.`
:::

Units held by a canceled or declined return are released back into `currentQuantity`, so a shopper who withdrew a request can raise a new one for the same item.

## Status Codes

| Status | Meaning |
|--------|---------|
| `200 OK` | Returnable items retrieved. |
| `401 Unauthorized` | Missing or invalid storefront key. |
| `401 Unauthorized` | No customer Bearer token was sent, or it is unknown, expired or revoked. |
| `404 Not Found` | The order does not exist. |
| `403 Forbidden` | The order belongs to another customer. |

## Related Resources

- [List Active Return Reasons for a Resolution Type](/api/rest-api/shop/returns/list-return-reasons) — the reason ids to choose from
- [List the Active Custom Fields of the Return Form](/api/rest-api/shop/returns/list-return-custom-fields) — the extra questions to answer in `custom_attributes`
- [Raise a Return Request](/api/rest-api/shop/returns/create-return) — raise a return against one order item
- [Returns (RMA)](/api/rest-api/shop/returns/) — the menu overview, including the settings that gate it
