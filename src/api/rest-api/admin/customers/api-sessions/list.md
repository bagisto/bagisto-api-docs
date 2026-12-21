---
outline: false
apiType: rest
examples:
  - id: admin-customer-api-sessions-list
    title: List Every Active Storefront Customer Session
    description: Every live storefront session across all customers, newest first, in a { data, meta } envelope.
    request: |
      curl -X GET "https://your-domain.com/api/admin/customers/api-sessions?per_page=10" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
    response: |
      HTTP/1.1 200 OK

      {
        "data": [
          {
            "id": 41,
            "customerId": 1529,
            "customerName": "John Doe",
            "customerEmail": "john@example.com",
            "channelId": 1,
            "name": "iPhone 15",
            "clientType": "mobile",
            "ipAddress": "203.0.113.5",
            "userAgent": "Shop/1.0",
            "lastIpAddress": "203.0.113.5",
            "lastUserAgent": "Shop/1.0",
            "lastUsedAt": "2026-10-23T10:00:00+00:00",
            "lastChannel": "rest",
            "refreshExpiresAt": "2026-11-22T10:00:00+00:00",
            "expiresAt": "2027-01-21T10:00:00+00:00",
            "revokedAt": null,
            "revokedReason": null,
            "createdAt": "2026-10-23T10:00:00+00:00",
            "message": null
          }
        ],
        "meta": {
          "currentPage": 1,
          "perPage": 10,
          "lastPage": 1,
          "total": 1,
          "from": 1,
          "to": 1
        }
      }
  - id: admin-customer-api-sessions-list-mobile
    title: Filter to the mobile sessions of one customer
    description: The same listing narrowed with the customer_id and client_type filters. Supplying several filters narrows the result.
    request: |
      curl -X GET "https://your-domain.com/api/admin/customers/api-sessions?customer_id=1529&client_type=mobile" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/json"
    response: |
      HTTP/1.1 200 OK

      {
        "data": [
          {
            "id": 41,
            "customerId": 1529,
            "customerName": "John Doe",
            "customerEmail": "john@example.com",
            "channelId": 1,
            "name": "iPhone 15",
            "clientType": "mobile",
            "ipAddress": "203.0.113.5",
            "userAgent": "Shop/1.0",
            "lastIpAddress": "203.0.113.5",
            "lastUserAgent": "Shop/1.0",
            "lastUsedAt": "2026-10-23T10:00:00+00:00",
            "lastChannel": "rest",
            "refreshExpiresAt": "2026-11-22T10:00:00+00:00",
            "expiresAt": "2027-01-21T10:00:00+00:00",
            "revokedAt": null,
            "revokedReason": null,
            "createdAt": "2026-10-23T10:00:00+00:00",
            "message": null
          }
        ],
        "meta": {
          "currentPage": 1,
          "perPage": 10,
          "lastPage": 1,
          "total": 1,
          "from": 1,
          "to": 1
        }
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: The bearer token is missing or invalid, its admin session was revoked, or the access token has expired
        solution: Refresh the admin access token, or sign in again.
      - error: 403 Forbidden
        cause: The role lacks customers.api_sessions
        solution: Grant the permission to the admin's role, or call with an admin that holds it.
---

# List Every Active Storefront Customer Session

Returns every live storefront login session of every customer, newest first, with where each was last used from. This is the store-wide view: one row per signed-in device across the whole customer base, which is what a security screen reads when looking for sessions to end.

Only **live** sessions are listed — see the [API Sessions overview](/api/rest-api/admin/customers/api-sessions/) for exactly what that means and what each field carries. For one customer's sessions, use [the customer-scoped listing](/api/rest-api/admin/customers/api-sessions/customer-sessions) rather than the `customer_id` filter when you also want a `404` for an unknown customer.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/customers/api-sessions` | GET |

## Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | integer | No | Page, 1-based. Anything below `1` is treated as `1`. |
| `per_page` | integer | No | Items per page. Default `10`, capped at `50`; `0` or less falls back to `10`. |
| `customer_id` | integer | No | Filter by customer. |
| `client_type` | string | No | Filter by client type: `web`, `mobile`, `pos`, `desktop` or `other`. |
| `channel_id` | integer | No | Filter by the channel the session was created on. |

Supplying several filters narrows the result (logical AND).

Three details the spec does not state, confirmed in `src/Admin/State/AdminCustomerApiSessionCollectionProvider.php`:

- The camelCase forms `customerId`, `clientType` and `channelId` are accepted as well as the snake_case names the spec declares. Prefer the documented snake_case names.
- A `client_type` outside the five known values is **ignored**, not rejected — the answer is the unfiltered listing rather than a `422`.
- `customer_id` and `channel_id` are ignored the same way when they are not a positive integer. An unknown but positive `customer_id` is applied, so it yields an empty page rather than a `404`.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <token>` — an admin access token or an admin API token |
| `Accept` | No | `application/json` |

## Response Fields

`200 OK`, as a `{ data, meta }` envelope. Each entry of `data` carries:

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The session id. Pass it to [Revoke a Customer Session](/api/rest-api/admin/customers/api-sessions/revoke). |
| `customerId` | integer | The customer the session belongs to. |
| `customerName` | string \| null | The customer's first and last name joined. |
| `customerEmail` | string \| null | The customer's email address. |
| `channelId` | integer \| null | The channel the session was created on. |
| `name` | string \| null | The device name the client sent at login. |
| `clientType` | string | `web`, `mobile`, `pos`, `desktop` or `other`. |
| `ipAddress` | string \| null | The address the session was started from. |
| `userAgent` | string \| null | The user agent the session was started with. |
| `lastIpAddress` | string \| null | The address the session was last used from. |
| `lastUserAgent` | string \| null | The user agent the session was last used with. |
| `lastUsedAt` | string \| null | When the session was last used, ISO-8601. Recorded at most once a minute. |
| `lastChannel` | string \| null | The transport the session was last used over: `rest` or `graphql`. |
| `refreshExpiresAt` | string \| null | When the refresh token expires unless the session is refreshed. |
| `expiresAt` | string \| null | The session's absolute lifetime. |
| `revokedAt` | null | Always `null` here — only live sessions are listed. |
| `revokedReason` | null | Always `null` here, for the same reason. |
| `createdAt` | string \| null | When the session was started. |
| `message` | null | Always `null` over REST. The field exists because the same resource carries the message of a revoke over GraphQL. |

Null fields are not stripped, so every key above is present on every row.

`meta` carries `currentPage`, `perPage`, `lastPage`, `total`, `from` and `to`. `from` and `to` are `null` when the page is empty.

## Permission

`customers.api_sessions`

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | The paginated list, in a `{ data, meta }` envelope. |
| `401` | The bearer token is missing or invalid, its session was revoked or its admin is inactive (`unauthenticated`), the access token expired (`access_token_expired` — refresh and retry), or the API token expired or was revoked (`api_token_expired`, `api_token_revoked`). |
| `403` | The role lacks `customers.api_sessions`, or the API token is being used from a domain it is not allowed from (`api_token_domain_mismatch`). |

No `404` is declared: an unmatched filter answers `200` with an empty `data` array.

```json
{
  "type": "/errors/403",
  "title": "Forbidden",
  "status": 403,
  "detail": "You do not have permission to perform this action."
}
```

## Related Resources

- [API Sessions](/api/rest-api/admin/customers/api-sessions/) — what a session holds and when it stops being live
- [List a Customer's Active Storefront Sessions](/api/rest-api/admin/customers/api-sessions/customer-sessions) — the same listing scoped to one customer
- [Revoke a Customer Session](/api/rest-api/admin/customers/api-sessions/revoke) — end one row of this list
- [End Every Storefront Session of a Customer](/api/rest-api/admin/customers/api-sessions/revoke-all) — end all of a customer's at once
- [List Customers](/api/rest-api/admin/customers/main/list) — resolve a `customerId` to a full customer record
- [Pagination](/api/pagination) — the `page` / `per_page` contract across the admin API
