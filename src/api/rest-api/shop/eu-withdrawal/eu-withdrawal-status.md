---
outline: false
examples:
  - id: eu-withdrawal-status
    title: Check Whether EU Withdrawal Is Enabled
    description: Whether customers can file an EU withdrawal on the current channel.
    request: |
      GET /api/shop/eu-withdrawal-status
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
    response: |
      [
        {
          "id": "default",
          "channel": "default",
          "enabled": false
        }
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: Storefront key is missing or invalid
        solution: Provide a valid X-STOREFRONT-KEY header
---

# Check Whether EU Withdrawal Is Enabled

Tells you whether the store offers the EU right-of-withdrawal form on the current channel. Check it before showing the withdrawal option on orders.

## Endpoint

```
GET /api/shop/eu-withdrawal-status
```

## Authentication

Public — send the storefront key. No customer token is needed. See the [Authentication](/api/rest-api/authentication) page.

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Channel code. |
| `channel` | string | Channel the setting was read for. |
| `enabled` | boolean | `true` when customers can file a withdrawal. The setting is per channel, so read it for the channel the customer is shopping. |

## Status Codes

| Status | Meaning |
|--------|---------|
| `200 OK` | The EU withdrawal setting of the current channel. |
| `401 Unauthorized` | The `X-STOREFRONT-KEY` header is missing. |
| `403 Forbidden` | The storefront key is invalid or inactive, or not allowed from this IP address. |

## Related Resources

- [File a Withdrawal Declaration as a Customer](/api/rest-api/shop/eu-withdrawal/create-eu-withdrawal)
- [File a Withdrawal Declaration as a Guest](/api/rest-api/shop/eu-withdrawal/create-guest-eu-withdrawal)
