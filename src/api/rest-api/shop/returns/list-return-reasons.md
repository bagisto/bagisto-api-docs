---
outline: false
examples:
  - id: list-return-reasons
    title: List Active Return Reasons for a Resolution Type
    description: List the active reasons a customer can pick when raising a return, filtered by resolution type.
    request: |
      GET /api/shop/return-reasons?resolution_type=return
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    response: |
      [
        { "id": 2, "title": "Damaged product", "position": 1 },
        { "id": 3, "title": "Wrong item delivered", "position": 2 },
        { "id": 4, "title": "No longer needed", "position": 3 }
      ]
    commonErrors:
      - error: 400 Bad Request
        cause: The resolution_type parameter is missing or not one of return / cancel_items
        solution: Provide a valid resolution_type — either return or cancel_items
      - error: 401 Unauthorized
        cause: No customer Bearer token was sent, or it is unknown, expired or revoked
        solution: Log in and provide a valid customer authentication token
      - error: 401 Unauthorized
        cause: Storefront key is missing or invalid
        solution: Provide a valid X-STOREFRONT-KEY header
---

# List Active Return Reasons for a Resolution Type

List the active reasons a customer can pick when raising a return, filtered by the resolution type. Use a reason's `id` as the `rma_reason_id` when calling [`POST /api/shop/returns`](/api/rest-api/shop/returns/create-return).

## Endpoint

```
GET /api/shop/return-reasons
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
| `resolution_type` | string | Yes | The resolution the reasons apply to — `return` or `cancel_items`. |

## Response Fields (200 OK)

The response is a plain JSON array. Each item is a reason object.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Numeric reason id — use as `rma_reason_id` when raising a return. |
| `title` | string | Reason label, e.g. `Damaged product`. |
| `position` | integer | Display order position. |

## Status Codes

| Status | Meaning |
|--------|---------|
| `200 OK` | Reasons retrieved. |
| `400 Bad Request` | `resolution_type` is missing or invalid. |
| `401 Unauthorized` | Missing or invalid storefront key. |
| `401 Unauthorized` | No customer Bearer token was sent, or it is unknown, expired or revoked. |

## Related Resources

- [List the Return-Eligible Items of One of the Customer's Orders](/api/rest-api/shop/returns/list-returnable-items) — and for how many units
- [Raise a Return Request](/api/rest-api/shop/returns/create-return) — raise a return against one order item
- [Returns (RMA)](/api/rest-api/shop/returns/) — the menu overview, including the settings that gate it
