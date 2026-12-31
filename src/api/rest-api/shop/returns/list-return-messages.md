---
outline: false
examples:
  - id: list-return-messages
    title: List the Conversation Messages of a Return Request
    description: List the conversation messages of a return (RMA) request owned by the authenticated customer, newest first.
    request: |
      GET /api/shop/return-messages?return_id=12
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    response: |
      [
        {
          "id": 88,
          "rmaId": 12,
          "message": "We have received your request and will inspect the item.",
          "isAdmin": true,
          "attachment": null,
          "attachmentUrl": null,
          "createdAt": "2026-07-20T10:40:00.000000Z"
        },
        {
          "id": 87,
          "rmaId": 12,
          "message": "The hoodie zipper is broken.",
          "isAdmin": false,
          "attachment": "zipper.jpg",
          "attachmentUrl": "https://example.com/api/shop/return-messages/87/attachment",
          "createdAt": "2026-07-20T10:20:00.000000Z"
        }
      ]
    commonErrors:
      - error: 400 Bad Request
        cause: The return_id parameter is missing
        solution: Provide the numeric id of a return owned by the authenticated customer
      - error: 401 Unauthorized
        cause: No customer Bearer token was sent, or it is unknown, expired or revoked
        solution: Log in and provide a valid customer authentication token
      - error: 401 Unauthorized
        cause: Storefront key is missing or invalid
        solution: Provide a valid X-STOREFRONT-KEY header
      - error: 404 Not Found
        cause: The return does not exist
        solution: Only return IDs belonging to the logged-in customer can be queried
      - error: 403 Forbidden
        cause: The record belongs to another customer
        solution: Use an id from this customer's own list
---

# List the Conversation Messages of a Return Request

List the conversation thread of a return (RMA) request, newest first. The return must belong to the authenticated customer. Each message is flagged with `isAdmin` so a client can tell who sent it, and carries an optional attachment downloaded through its own authenticated URL.

## Endpoint

```
GET /api/shop/return-messages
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
| `return_id` | integer | Yes | Id of the return whose messages to list. Must belong to the authenticated customer. |

## Response Fields (200 OK)

The response is a plain JSON array. Each item is a message object.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Numeric message id. |
| `rmaId` | integer | Id of the return the message belongs to. |
| `message` | string | The message text. |
| `isAdmin` | boolean | `true` if sent by the store, `false` if sent by the customer. |
| `attachment` | string | File name as the sender uploaded it, or `null`. |
| `attachmentUrl` | string | URL of the attachment — `GET /api/shop/return-messages/{id}/attachment`, which needs the customer token — or `null`. It is not a public storage URL. |
| `createdAt` | string | ISO 8601 message timestamp. |

## Status Codes

| Status | Meaning |
|--------|---------|
| `200 OK` | Messages retrieved. |
| `400 Bad Request` | `return_id` is missing. |
| `401 Unauthorized` | Missing or invalid storefront key. |
| `401 Unauthorized` | No customer Bearer token was sent, or it is unknown, expired or revoked. |
| `404 Not Found` | The return does not exist. |
| `403 Forbidden` | The return belongs to another customer. |

## Related Resources

- [Send a Message on a Return Request](/api/rest-api/shop/returns/send-return-message) — add a message to that thread
- [Get One of the Customer's Return Requests](/api/rest-api/shop/returns/view-return) — one return with its status flags
- [Returns (RMA)](/api/rest-api/shop/returns/) — the menu overview, including the settings that gate it
