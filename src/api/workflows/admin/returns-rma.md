---
outline: false
---

# Returns / RMA (Admin)

Process the return requests customers raise on the storefront: review the queue, move a request through its status chain, exchange messages with the customer, and reopen a closed request. This is the back-office half of the storefront [Returns / RMA](/api/workflows/shop/returns-rma) flow.

Every call below links to its **REST** endpoint page for concreteness. The sequence is transport-agnostic — the same flow works over GraphQL with the equivalent query or mutation, and each REST page cross-links to its GraphQL twin. Pick whichever transport your client uses; only the request shape changes, never the order of steps.

## Agent-Ask Inputs

- **Admin credential** — ask the user for the admin's email and password, or an API token from *Settings → API Tokens*; send it as `Authorization: Bearer <token>`. Reads need the RMA-requests permission; creating a return needs its create permission. A missing permission returns 403.
- **Server URL** — ask the user for their Bagisto server's base URL (e.g. `https://store.example.com`) and prefix every endpoint path with it. Never assume localhost or a demo domain.

## Two Separate Surfaces

The menu splits into the **queue** — the requests themselves, under Sales — and the **reference data** that governs it, under Settings. Both live under the same `rma` path prefix even though the admin panel shows them in different menus, which is the first thing that trips people up.

| Surface | Path | Purpose |
|---|---|---|
| Requests | `/api/admin/rma/requests` | The queue: list, view, create, status changes, reopen |
| Messages | `/api/admin/rma/messages` | The conversation attached to a request |
| Reasons | `/api/admin/rma/reasons` | Why a customer may return — offered on the storefront form |
| Statuses | `/api/admin/rma/statuses` | The status vocabulary a request moves through |
| Rules | `/api/admin/rma/rules` | Eligibility: the return window and what qualifies |
| Custom fields | `/api/admin/rma/custom-fields` | Extra fields captured on the request form |

Set up the reference data before expecting the storefront form to work — a store with no active reason gives the customer nothing to pick.

## The Queue Flow

```mermaid
flowchart TD
  list[GET rma/requests<br/>the queue] --> detail[GET rma/requests/id<br/>full request + availableStatuses]
  detail --> decide{Action?}
  decide -- move it on --> status[POST id/update-status<br/>pick from availableStatuses]
  decide -- ask the customer --> msg[POST rma/messages]
  decide -- closed too early --> reopen[POST id/reopen<br/>only when canReopen]
  msg --> detail
  status --> detail
```

| # | Step | Call |
|---|------|------|
| 1 | List the queue | [List Returns](/api/rest-api/admin/sales/returns/list-returns) |
| 2 | Open one request | [Get Return](/api/rest-api/admin/sales/returns/get-return) |
| 3 | Move its status | [Update Status](/api/rest-api/admin/sales/returns/update-status) |
| 4 | Read the conversation | [List Return Messages](/api/rest-api/admin/sales/returns/list-return-messages) |
| 5 | Reply to the customer | [Send Return Message](/api/rest-api/admin/sales/returns/send-return-message) — attachments go to the private disk |
| 6 | Reopen a closed request | [Reopen Return](/api/rest-api/admin/sales/returns/reopen-return) |

## Never Hard-Code the Status List

A request carries `statusId`, `statusTitle`, and `statusColor` — but the field that matters when you build a UI is **`availableStatuses`** on the detail response. It lists only the transitions legal *from where the request currently stands*, as `{ id, title }` pairs:

```json
"availableStatuses": [
  { "id": 2, "title": "Approved" },
  { "id": 7, "title": "Request Declined" }
]
```

Render your status dropdown from that array and pass the chosen `id` to update-status. The full vocabulary from [List Statuses](/api/rest-api/admin/settings/return-statuses/list) is the *catalogue*, not the set of legal next moves — a request sitting at "Pending Review" cannot jump straight to "Refunded", and offering that choice produces a rejected call.

The nine shipped statuses are Pending Review, Approved, Awaiting Return, Return In Transit, Refunded, Solved, Request Declined, Item Canceled, and Request Canceled. All are editable, so treat titles as data rather than constants.

## Reopening

`canReopen` on the detail response tells you whether the reopen action applies — it is only meaningful once a request has reached a closed state. Show the button from that boolean rather than inferring it from the status title, which is editable and translatable.

## Creating a Return as the Admin

Admins can raise a return on the customer's behalf, which is how a phone or email request gets into the system. It needs two lookups first:

1. [Returnable Items](/api/rest-api/admin/sales/returns/list-returnable-items) — which of the order's items are still eligible, given the return window from the active rule.
2. [Return Reasons](/api/rest-api/admin/sales/returns/list-return-reasons) — filtered by `resolutionType`, because a reason may permit a return, a cancellation, or both.

Then [Create Return](/api/rest-api/admin/sales/returns/create-return) with the order, the items, and the chosen reason.

A reason carries an `isAdmin` flag. Reasons flagged admin-only never appear on the storefront form and exist for exactly this path — so the list an admin sees can legitimately be longer than the customer's.

## Reference data, and Why the Order Matters

Rules decide **eligibility**, so they gate everything else. A rule defines the return period in days plus what it applies to; the returnable-items lookup is computed against it, and an order outside the window returns nothing eligible no matter how the request is filed. Configure a rule before testing the flow end to end, or the storefront form will look broken when it is behaving correctly.

Reasons, statuses, and custom fields are ordinary CRUD with mass-delete and mass-update-status, documented under Settings:

- [Return Reasons](/api/rest-api/admin/settings/return-reasons/list)
- [Return Statuses](/api/rest-api/admin/settings/return-statuses/list)
- [Return Rules](/api/rest-api/admin/settings/return-rules/list)
- [Return Custom Fields](/api/rest-api/admin/settings/return-custom-fields/list)

## Where This Meets the Storefront

The customer raises and tracks the request through the [storefront RMA flow](/api/workflows/shop/returns-rma); the admin sees the same record here. Messages are shared — a reply sent from either side appears in the other's conversation — so the two flows are one thread, not two.

## Attachments Are Not Public Links

A file an admin attaches to a return message is written to the **private** disk, so there is no URL a client can hand to a browser. Fetch it through the attachment endpoint, which streams it after checking the caller — that is the only way to read one.

Files attached before v3.0.0-beta1 were written to the public disk and keep working: the endpoint reads the private disk first and falls back to the default one, as core does. The upgrade does not move them, so a store that wants them off a public URL has to move the folder itself during a maintenance window.

Customer attachments sent from the storefront are a different case — those are still stored publicly and their `attachmentUrl` is a direct link. Do not assume the two sides behave the same way.
