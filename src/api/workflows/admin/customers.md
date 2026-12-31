---
outline: false
---

# Customers — Sessions and GDPR (Admin)

Most of the Customers menu is straight CRUD — customers, groups, review moderation, notes, addresses — covered in the [blueprint](/api/workflows/admin/build-an-admin-dashboard#_4-customers). Two areas need explaining because they do not map to a simple call: **storefront sessions** (seeing and ending the API sessions a customer has open) and **GDPR** (approving a request can cascade a customer delete, and the data export dumps every related table).

## Agent-Ask Inputs

- **Admin credential** — ask the user for the admin's email and password, or an API token from *Settings → API Tokens*; send it as `Authorization: Bearer <token>`. The calls below need `customers.api_sessions`, `customers.api_sessions.delete` and the GDPR permissions on the calling admin's role, or they answer `403`.
- **Server URL** — ask the user for their Bagisto server's base URL (e.g. `https://store.example.com`) and prefix every endpoint path with it. Never assume localhost or a demo domain.

## Customer Storefront Sessions

::: warning Impersonation is gone
Earlier releases offered an impersonation call that minted a short-lived customer token so an admin could act as the customer — the headless version of the panel's *Login as Customer*. **It was removed in v3.0.0-beta1 with no replacement**, on both REST and GraphQL. Nothing issues a customer token to an admin any more; a customer token comes only from that customer signing in. If your client calls it, remove the call.
:::

What an admin *can* do is see and end the storefront sessions a customer has open. Every customer login starts a session, which holds a refresh token and a trail of where the access tokens were last used — so this is both the support tool ("why is this person still signed in on a lost phone?") and the security tool ("end everything now").

```mermaid
flowchart LR
  list[List the customer's sessions<br/>device, client type, last used, last IP] --> pick{End one,<br/>or all?}
  pick -- one --> one[Revoke that session]
  pick -- all --> all[End every session of the customer]
  one --> gone[Access and refresh tokens<br/>stop working at once]
  all --> gone
```

| What | Call | Permission |
|---|---|---|
| Every customer's live sessions | `GET /api/admin/customers/api-sessions` | `customers.api_sessions` |
| One customer's live sessions | `GET /api/admin/customers/{customer_id}/api-sessions` | `customers.api_sessions` |
| End one session | `DELETE /api/admin/customers/api-sessions/{id}` | `customers.api_sessions.delete` |
| End every session of a customer | `DELETE /api/admin/customers/{customer_id}/api-sessions` | `customers.api_sessions.delete` |

Over GraphQL the list is one query, `adminCustomerApiSessions`, with optional `customer_id`, `client_type` and `channel_id` arguments — pass `customer_id` for the single-customer view rather than looking for a second field. Ending every session of a customer is the `revokeSessionsAdminCustomer` mutation, which answers under `adminCustomer` with `revoked` (how many sessions ended), `customerId` and `message`.

Each session row carries `name` and `clientType` (the device label the client sent at login), `ipAddress` and `userAgent` from the login, `lastUsedAt`, `lastIpAddress` and `lastChannel` from the most recent request, and `expiresAt` / `refreshExpiresAt`. Show the last-used columns rather than the created-at ones — a session that has not been used in a month is the one a support agent cares about.

Revoking takes effect immediately: the customer's access token is refused on the next request and their refresh token no longer exchanges, so they have to sign in again. Ending a session on the admin side is the correct answer to a reported account compromise.

## GDPR Data Requests

The queue has a [list](/api/rest-api/admin/customers/gdpr/list) and a [detail](/api/rest-api/admin/customers/gdpr/detail) view, plus status updates and two actions. A request has a type (update or delete) and a status (pending, processing, declined, approved, or revoked).

### Update the Status

[Update](/api/rest-api/admin/customers/gdpr/update) (a `PUT`) is a pure metadata change — it sets the status and an optional message, and fires the status-update email listener. Use it for moves like pending → processing or pending → declined. The allowed values are `pending`, `processing`, `declined` and `approved`; anything else is rejected with `422`.

### Process the Request (the Destructive Action)

[Process](/api/rest-api/admin/customers/gdpr/process) is where a request is actually carried out:

- A **delete** request is approved **and cascades a real customer delete** — it runs the core delete, so the GDPR module's own listeners fire.
- An **update** request is marked approved but **leaves the customer untouched**. The request only carries a free-form message describing what to change; apply the actual edit through the normal customer-update endpoint afterwards.

Processing an already-approved request is refused with `422`. Over GraphQL the mutation is `processAdminCustomerGdprRequest`; its input field is `requestId`, not `id`, and it answers under `adminCustomerGdprRequest` with `status`, `customerDeleted`, `processedAt` and `message`. Read `customerDeleted` to know whether the cascade actually ran — that is what separates an approved delete request from an approved update request.

### Export the Customer's Data

[Download data](/api/rest-api/admin/customers/gdpr/download-data) is ad hoc — it is not tied to a request row. `POST /api/admin/customers/{customer_id}/gdpr-download-data` takes no body and returns the customer's full footprint (profile, addresses, orders, reviews, wishlist, notes) with the password and remember-token stripped. Over GraphQL it is `downloadGdprDataAdminCustomer`, answering under `adminCustomer` with `data`, `customerEmail` and `generatedAt`.

### Delete the Request Row

[Delete](/api/rest-api/admin/customers/gdpr/delete) removes the request record only; no customer data is touched.

## Gotcha: Deleting a Customer with Active Orders

The plain customer delete is guarded — a customer with pending or processing orders cannot be deleted, and the call returns `400`. The GDPR delete-request path runs that same core delete, so the same guard applies there. Resolve or cancel the customer's active orders first.

## Status Codes to Handle

Every call above links to its **REST** endpoint page for concreteness. The sequence is transport-agnostic — the same flow works over GraphQL with the equivalent query or mutation, and each REST page cross-links to its GraphQL twin. Pick whichever transport your client uses; only the request shape changes, never the order of steps.

`200` / `201` success · `400` delete guard (active orders) · `401` unauthenticated · `403` the role lacks the permission · `404` not found · `422` invalid status, or an already-processed GDPR request.
