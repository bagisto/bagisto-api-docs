---
outline: false
examples:
  - id: view-gdpr-request
    title: Get One of the Customer's Own GDPR Data Requests
    description: Retrieve a single GDPR data request owned by the authenticated customer.
    request: |
      GET /api/shop/gdpr-requests/12
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    response: |
      {
        "id": 12,
        "type": "delete",
        "status": "pending",
        "message": "Please delete my account data.",
        "email": "jane@example.com",
        "revokedAt": null,
        "createdAt": "2026-06-25T10:30:00.000000Z",
        "updatedAt": "2026-06-25T10:30:00.000000Z",
        "successMessage": null,
        "customer": "/api/shop/customers/7"
      }
    commonErrors:
      - error: 400 Bad Request
        cause: GDPR data requests are turned off in the store's admin configuration
        solution: Re-enable GDPR from the admin configuration before calling this endpoint
      - error: 401 Unauthorized
        cause: No customer Bearer token was sent, or it is unknown, expired or revoked
        solution: Log in and provide a valid customer authentication token
      - error: 404 Not Found
        cause: The request does not exist
        solution: Only request IDs belonging to the logged-in customer can be viewed
      - error: 403 Forbidden
        cause: The record belongs to another customer
        solution: Use an id from this customer's own list
---

# Get One of the Customer's Own GDPR Data Requests

Retrieve a single GDPR data request **owned by the authenticated customer**. If the request belongs to a different customer, the endpoint returns HTTP 403; if it does not exist, HTTP 404. A customer can only view their own requests.

## Endpoint

```
GET /api/shop/gdpr-requests/{id}
```

## Authentication

This endpoint requires an authenticated customer — send the storefront key and a customer Bearer token. See the [Authentication](/api/rest-api/authentication) page.

## GDPR must be enabled

If GDPR data requests are disabled in the store's admin configuration, the endpoint returns **HTTP 400** with the message **"GDPR data requests are disabled. Please enable GDPR from the admin configuration."** The feature has been turned off on the admin side.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | Bearer token (customer login required) |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | The request ID. |

## Response Fields (200 OK)

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Request ID. |
| `type` | string | Request type: `delete` or `update`. |
| `status` | string | Request status: `pending`, `processing`, `declined`, `approved`, `revoked`. |
| `message` | string | The customer's message describing the request. |
| `email` | string | Email address tied to the request. |
| `revokedAt` | string | ISO 8601 timestamp when revoked, or `null`. |
| `createdAt` | string | ISO 8601 creation timestamp. |
| `updatedAt` | string | ISO 8601 last update timestamp. |
| `successMessage` | string | Populated only on a write response — always `null` when reading one request. |
| `customer` | string | IRI of the owning customer — a path string, not a nested object. |

## Status Codes

| Status | Meaning |
|--------|---------|
| `200 OK` | Request returned. |
| `400 Bad Request` | GDPR is disabled in the store's admin configuration. |
| `401 Unauthorized` | Missing or invalid storefront key. |
| `401 Unauthorized` | No customer Bearer token was sent, or it is unknown, expired or revoked. |
| `404 Not Found` | The request does not exist. |
| `403 Forbidden` | The request belongs to another customer. |

## Related Resources

- [List the Customer's Own GDPR Data Requests](/api/rest-api/shop/gdpr-requests/list-gdpr-requests)
- [Revoke a GDPR Data Request](/api/rest-api/shop/gdpr-requests/revoke-gdpr-request) — withdraw a request still being processed
- [GDPR Data Requests](/api/rest-api/shop/gdpr-requests/) — the menu overview, including the setting that gates it
