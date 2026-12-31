---
outline: false
---

# Customer API Sessions

Every storefront login starts a **customer API session**: the record behind a customer's access and refresh token pair, holding the device the session began on and where its tokens have been used since. This menu is the admin side of that — seeing a customer's open sessions, and ending them.

::: warning Impersonation is gone
Earlier releases offered an impersonation call that minted a short-lived customer token so an admin could act as the customer — the headless version of the panel's *Login as Customer*. **It was removed in v3.0.0-beta1 with no replacement**, on both REST and GraphQL. Nothing issues a customer token to an admin any more; a customer token comes only from that customer signing in. If your client calls it, remove the call.
:::

What an admin *can* do is read and end these sessions. That covers both halves of what impersonation was reached for in practice: the support question ("is this person still signed in on the phone they lost?") and the security answer ("end everything now"). What it deliberately does not cover is acting as the customer.

## Field meanings

| Field | Type | Meaning |
|-------|------|---------|
| `id` | `ID!` | Resource IRI — `/api/admin/customers/api-sessions/{id}`. |
| `_id` | `Int` | The session row id. |
| `customerId` / `customerName` / `customerEmail` | `Int` / `String` / `String` | The customer the session belongs to. |
| `channelId` | `Int` | The channel the session was created on. |
| `name` | `String` | The device label the client sent at login. |
| `clientType` | `String` | `web`, `mobile`, `pos`, `desktop` or `other`. |
| `ipAddress` / `userAgent` | `String` | Where the session was started from. |
| `lastIpAddress` / `lastUserAgent` | `String` | Where the most recent request came from. |
| `lastUsedAt` | `String` | When the session was last used, recorded at most once a minute. |
| `lastChannel` | `String` | The transport of the most recent request — `rest` or `graphql`. |
| `refreshExpiresAt` | `String` | When the refresh token expires unless the session is refreshed. |
| `expiresAt` | `String` | When the session reaches its absolute lifetime. |
| `revokedAt` / `revokedReason` | `String` | Set once the session ends; `null` while it is live. |
| `createdAt` | `String` | When the customer signed in. |
| `message` | `String` | The confirmation of a revoke. `null` on a read or a list. |

Show the **last-used** columns rather than the created-at ones — a session that has not been used in a month is the one a support agent cares about.

### Not the same shape as an admin session

A customer session carries **no `status` and no `isCurrent`**: an admin reading these is never inside one of them, and the collection returns live sessions, so there is no status to discriminate on. Both fields exist on [admin sessions](/api/graphql-api/admin/settings/api-sessions/) and selecting either here is a validation error.

## Revoking takes effect immediately

The customer's access token is refused on the next request and their refresh token no longer exchanges, so they have to sign in again. Ending a session on the admin side is the correct answer to a reported account compromise.

## Operations in this menu

| Action | Operation |
|--------|-----------|
| [List Every Active Storefront Customer Session](./list.md) | `adminCustomerApiSessions` query collection |
| [Revoke a Customer Session](./delete.md) | `deleteAdminCustomerApiSession` mutation |
| [End Every Storefront Session of a Customer](./revoke-all.md) | `revokeSessionsAdminCustomer` mutation |

There is **no second query** for one customer's sessions. Pass `customer_id` to `adminCustomerApiSessions` for that view — over REST the two are separate paths, over GraphQL they are one field.

Reading needs the `customers.api_sessions` permission; ending a session needs `customers.api_sessions.delete`. Note the underscore: these two are the one place the API's permission keys use `api_sessions` rather than a dotted `api.sessions`. Both need an admin Bearer token — see [Authentication](/api/graphql-api/admin/authentication).
