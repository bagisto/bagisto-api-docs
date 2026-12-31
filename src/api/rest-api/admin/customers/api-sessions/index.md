---
outline: false
apiType: rest
---

# API Sessions

The API Sessions menu is the admin view of the **storefront login sessions customers hold** — one row per device a shopper is signed in from, with where that session was started and last used, and the two calls that end a session. It mirrors the admin **Customers → API Sessions** screen.

A customer session is created when a shopper logs in or registers against the storefront API, and it carries both tokens that session authenticates with: the short-lived access token and the long-lived refresh token. These endpoints let an admin see those sessions and end them; nothing here mints a token or acts as the customer.

## What replaced impersonation

This menu is what an admin reaches for in place of **"Login as Customer"**, which was removed in v3.0.0-beta1. A token minted on a customer's behalf sat outside the session model, so sessions are now inspected and ended rather than borrowed. To see the storefront as a shopper sees it, sign in as a test customer with [`POST /api/shop/customer/login`](/api/rest-api/shop/customers/customer-login) and use that session's own access token.

## What "active" means

Every endpoint in this menu reads **live sessions only**. A session is live when all three hold:

- it has not been revoked — by the customer, by an admin, by a password change or reset, or by the per-customer session limit;
- it has not reached its absolute lifetime (`expiresAt`);
- it has not sat unused past its refresh lifetime (`refreshExpiresAt`), beyond which it can never be refreshed again.

Sessions that fail any of those never appear in these listings and cannot be revoked — the revoke call answers `404` for them. The admin panel's own datagrid additionally shows revoked and expired rows; the API does not.

## What a session row holds

| Field | Meaning |
|-------|---------|
| `id` | The session id. Pass it to the single-session revoke. |
| `customerId` / `customerName` / `customerEmail` | The customer the session belongs to. The name and email are read from the customer record, so both are `null` if the customer has since been removed. |
| `channelId` | The channel the session was created on. |
| `name` | The device name the client sent at login, such as `iPhone 15`. |
| `clientType` | The kind of client: `web`, `mobile`, `pos`, `desktop` or `other`. An empty or unrecognised value is stored as `other`. |
| `ipAddress` / `userAgent` | Where the session was started from. |
| `lastIpAddress` / `lastUserAgent` / `lastUsedAt` / `lastChannel` | Where and how the session was last used. `lastChannel` is `rest` or `graphql`. `lastUsedAt` is recorded at most once a minute, so it is a rough "last seen", not a per-request timestamp. |
| `refreshExpiresAt` | When the refresh token expires unless the session is refreshed. |
| `expiresAt` | The session's absolute lifetime. |
| `revokedAt` / `revokedReason` | When and why the session was ended. Always `null` in these responses, which list live sessions only. |
| `createdAt` | When the session was started. |
| `message` | Always `null` over REST. The field exists because the same resource carries the message of a revoke over GraphQL. |

Null fields are not stripped, so every key above is present on every row.

## What revoking does

Revoking ends the session and **invalidates its access token and its refresh token at once** — the device stops being authenticated on its next call and cannot refresh its way back in; the shopper has to log in again. The session is stored with the revoke reason `revoked_by_admin`, and the revoke is written to the admin API audit log with the admin who performed it.

The two revoke calls differ in more than scope:

| | Single session | Every session of a customer |
|---|---|---|
| Path | `/api/admin/customers/api-sessions/{id}` | `/api/admin/customers/{customer_id}/api-sessions` |
| Success status | `204 No Content` | `200 OK` |
| Response body | None | `{ customerId, revoked, message }` |
| `404` when | No **live** session has this id | No customer has this id |

## Pagination

Both listings return a `{ data, meta }` envelope and are newest-session-first (descending id). Page with `page` and `per_page`; `per_page` defaults to `10` and is capped at `50`. `meta` carries `currentPage`, `perPage`, `lastPage`, `total`, `from` and `to`.

## Endpoints in this menu

| Action | Endpoint |
|--------|----------|
| [List Every Active Storefront Customer Session](/api/rest-api/admin/customers/api-sessions/list) | `GET /api/admin/customers/api-sessions` |
| [List a Customer's Active Storefront Sessions](/api/rest-api/admin/customers/api-sessions/customer-sessions) | `GET /api/admin/customers/{customer_id}/api-sessions` |
| [Revoke a Customer Session](/api/rest-api/admin/customers/api-sessions/revoke) | `DELETE /api/admin/customers/api-sessions/{id}` |
| [End Every Storefront Session of a Customer](/api/rest-api/admin/customers/api-sessions/revoke-all) | `DELETE /api/admin/customers/{customer_id}/api-sessions` |

## Permission

Reading needs `customers.api_sessions`; either revoke needs `customers.api_sessions.delete`. A role without the key gets a `403`.

## Related Resources

- [List the Signed-in Customer's Active Sessions](/api/rest-api/shop/customers/list-customer-sessions) — the same sessions as the shopper sees them in their own account area
- [Refresh the Access Token](/api/rest-api/shop/customers/refresh-token) — the call a revoked session can no longer make
- [Customers](/api/rest-api/admin/customers/main/) — the customer records these sessions belong to
- [Authentication](/api/authentication) — the full storefront and admin token model
