---
outline: false
examples:
  - id: revoke-gdpr-request
    title: Revoke a GDPR Data Request
    description: Withdraw a pending or processing GDPR data request owned by the authenticated customer.
    request: |
      POST /api/shop/gdpr-requests/12/revoke
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    response: |
      {
        "id": 12,
        "type": "delete",
        "status": "revoked",
        "message": "Please delete my account data.",
        "email": "jane@example.com",
        "revokedAt": "2026-06-25 11:05:00",
        "createdAt": "2026-06-25T10:30:00.000000Z",
        "updatedAt": "2026-06-25T11:05:00.000000Z",
        "successMessage": null,
        "customer": "/api/shop/customers/7"
      }
    commonErrors:
      - error: 400 Bad Request
        cause: GDPR data requests are turned off in the store's admin configuration
        solution: Re-enable GDPR from the admin configuration before revoking a request
      - error: 422 Unprocessable Entity
        cause: The request is not in a pending or processing state
        solution: Only pending or processing requests can be revoked
      - error: 404 Not Found
        cause: The request does not exist
        solution: Only request IDs belonging to the logged-in customer can be revoked
      - error: 403 Forbidden
        cause: The record belongs to another customer
        solution: Use an id from this customer's own list
      - error: 401 Unauthorized
        cause: No customer Bearer token was sent, or it is unknown, expired or revoked
        solution: Log in and provide a valid customer authentication token
---

# Revoke a GDPR Data Request

Withdraw a GDPR data request the customer raised earlier. Revoking sets the request's status to `revoked` and stamps `revokedAt`. A request can only be revoked while it is still `pending` or `processing` — once it has been declined or approved it can no longer be revoked. The revoked request is returned in full.

## Endpoint

```
POST /api/shop/gdpr-requests/{id}/revoke
```

Send an empty JSON body (`{}`).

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
| `id` | integer | Yes | The request ID to revoke. |

## Response Fields (200 OK)

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Request ID. |
| `type` | string | Request type: `delete` or `update`. |
| `status` | string | Request status — `revoked` after a successful revoke. |
| `message` | string | The message supplied in the request. |
| `email` | string | Email address tied to the request. |
| `revokedAt` | string | Timestamp of the revocation, as a plain date-time rather than the ISO 8601 form the other two use. |
| `createdAt` | string | ISO 8601 creation timestamp. |
| `updatedAt` | string | ISO 8601 last update timestamp. |
| `successMessage` | string | Confirmation message, `null` when the store returns none. |
| `customer` | string | IRI of the owning customer — a path string, not a nested object. |

## Status Codes

| Status | Meaning |
|--------|---------|
| `200 OK` | Request revoked. |
| `400 Bad Request` | GDPR is disabled in the store's admin configuration. |
| `401 Unauthorized` | Missing or invalid storefront key. |
| `401 Unauthorized` | No customer Bearer token was sent, or it is unknown, expired or revoked. |
| `404 Not Found` | The request does not exist. |
| `403 Forbidden` | The request belongs to another customer. |
| `422 Unprocessable Entity` | The request is not in a `pending` or `processing` state. |

## Related Resources

- [Raise a GDPR Data Request](/api/rest-api/shop/gdpr-requests/create-gdpr-request) — raise a delete or update request
- [Delete a GDPR Data Request](/api/rest-api/shop/gdpr-requests/delete-gdpr-request) — remove the request record
- [GDPR Data Requests](/api/rest-api/shop/gdpr-requests/) — the menu overview, including the setting that gates it
