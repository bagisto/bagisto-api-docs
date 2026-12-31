---
outline: false
apiType: rest
examples:
  - id: admin-customer-api-sessions-for-customer
    title: List a Customer's Active Storefront Sessions
    description: The live storefront sessions of one customer, newest first, in a { data, meta } envelope. The customer must exist, or the call answers 404.
    request: |
      curl -X GET "https://your-domain.com/api/admin/customers/1529/api-sessions" \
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
      - error: 404 Not Found
        cause: No customer has this id
        solution: Check the customer_id against GET /api/admin/customers.
---

# List a Customer's Active Storefront Sessions

Returns the live storefront login sessions of one customer, newest first. This is the per-customer view the admin opens from a customer record: every device that customer is currently signed in from, and the ids to revoke.

The rows are identical to the store-wide listing's — see the [API Sessions overview](/api/rest-api/admin/customers/api-sessions/) for what each field carries and when a session stops being live.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/customers/{customer_id}/api-sessions` | GET |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `customer_id` | integer | Yes | Customer ID. Digits only — the route accepts no other shape. |

The customer is looked up before anything else, so an id no customer holds answers `404` rather than an empty page. That is the difference from [the store-wide listing](/api/rest-api/admin/customers/api-sessions/list), whose `customer_id` **filter** answers `200` with an empty `data` array for an unknown id.

## Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | integer | No | Page, 1-based. Anything below `1` is treated as `1`. |
| `per_page` | integer | No | Items per page. Default `10`, capped at `50`; `0` or less falls back to `10`. |
| `client_type` | string | No | Filter by client type: `web`, `mobile`, `pos`, `desktop` or `other`. |
| `channel_id` | integer | No | Filter by the channel the session was created on. |

There is no `customer_id` query parameter on this operation — the path already scopes it, and the path wins over any filter sent alongside it.

As on the store-wide listing, the camelCase forms `clientType` and `channelId` are accepted as well, and a `client_type` outside the five known values — or a `channel_id` that is not a positive integer — is ignored rather than rejected. Both behaviours come from `src/Admin/State/AdminCustomerApiSessionCollectionProvider.php` and are not stated in the spec.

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
| `customerId` | integer | The customer — the same value on every row here. |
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

`meta` carries `currentPage`, `perPage`, `lastPage`, `total`, `from` and `to`. A customer with no live session answers `200` with an empty `data` array and `from` and `to` set to `null`, not a `404`.

## Permission

`customers.api_sessions`

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | The paginated list, in a `{ data, meta }` envelope. |
| `401` | The bearer token is missing or invalid, its session was revoked or its admin is inactive (`unauthenticated`), the access token expired (`access_token_expired` — refresh and retry), or the API token expired or was revoked (`api_token_expired`, `api_token_revoked`). |
| `403` | The role lacks `customers.api_sessions`, or the API token is being used from a domain it is not allowed from (`api_token_domain_mismatch`). |
| `404` | No customer has this id. |

## Related Resources

- [API Sessions](/api/rest-api/admin/customers/api-sessions/) — what a session holds and when it stops being live
- [List Every Active Storefront Customer Session](/api/rest-api/admin/customers/api-sessions/list) — the same listing across every customer
- [Revoke a Customer Session](/api/rest-api/admin/customers/api-sessions/revoke) — end one row of this list
- [End Every Storefront Session of a Customer](/api/rest-api/admin/customers/api-sessions/revoke-all) — end all of them in one call
- [Customer Detail](/api/rest-api/admin/customers/main/detail) — the customer record these sessions belong to
- [List the Signed-in Customer's Active Sessions](/api/rest-api/shop/customers/list-customer-sessions) — the same sessions as the shopper sees them
