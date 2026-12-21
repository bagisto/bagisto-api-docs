---
outline: false
---

# Admin Workflows

The back-office call-sequences — how a client drives the Admin API (`/api/admin/*` REST + `POST /api/admin/graphql`) to rebuild any admin-panel screen. The Admin API mirrors the admin panel **menu-for-menu**.

## Agent-Ask Inputs

- **Admin credential** — ask the user for the admin's email and password, or an API token from *Settings → API Tokens*. Sign in with the admin login endpoint and send the returned `accessToken`, or send the API token directly; either goes in `Authorization: Bearer <token>`. The agent never mints an API token — only the admin panel or the console creates one.
- **Server URL** — ask the user for their Bagisto server's base URL (e.g. `https://store.example.com`) and prefix every endpoint path with it. Never assume localhost or a demo domain.

## The Core Pattern: List → Detail → Action

Almost every admin screen is the same shape:

- **List** — `GET` the resource collection under `/api/admin` → a `{ data, meta }` envelope. Drive tables with `?page=` + `?per_page=` (default 10, cap 50) + the screen's filters. Page-count headers: `X-Total-Count`, `X-Page`, `X-Per-Page`, `X-Total-Pages`.
- **Detail** — `GET` the same path with the record's `{id}` → the full record with relations embedded (no follow-up calls).
- **Action** — `POST` / `PUT` / `DELETE` for create/update/delete, plus per-record actions named as a kebab-case verb after the resource (`.../{id}/cancel`, `.../{id}/place-order`) and bulk actions as `.../mass-delete` or `.../mass-update-status`. Each action has its own eligibility rules and permission gate.

Every read now needs the ACL key of the matching admin screen, not merely a valid token, and a token carries no permissions of its own — it acts as its admin, whose role is read on every request. A missing permission is **403**, returned before any eligibility rule is checked.

## Start Here

- **[Build an Admin Dashboard](/api/workflows/admin/build-an-admin-dashboard)** — the complete blueprint: every admin menu (Sales, Catalog, Customers, Marketing, CMS, Settings, Configuration, Dashboard/Reporting) mapped to its API. Read this for the whole picture.

## Complicated Flows (with Theory)

| Workflow | Why it needs its own page |
|----------|---------------------------|
| [Create-Order Flow](/api/workflows/admin/create-order-flow) | A strict sequential draft-cart state machine (409 on wrong step), booking blocked, non-saleable guard, and every cart mutation answering under one payload key. |
| [Product Management](/api/workflows/admin/product-management) | Attributes → families → product schema chain, two-step create (7 types, `super_attributes`), partial-update wipe traps, image/inventory/price sub-panels. |
| [Order Fulfillment Actions](/api/workflows/admin/order-fulfillment-actions) | Invoice/ship/refund/cancel eligibility guards, PayPal-invoice block, per-SKU qty, inventory-at-source, `canCreateTransaction`. |
| [Customers (Sessions & GDPR)](/api/workflows/admin/customers) | Revoking a storefront session takes effect on the next request; GDPR process cascades a customer delete; the data export dumps every related table. |
| [Marketing](/api/workflows/admin/marketing) | Catalog-rule reindex timeout on a `sync` queue, campaign send (recipient resolution + status guard), coupon generate, sitemap sync-generate. |
| [Configuration](/api/workflows/admin/configuration) | Generic slug-scoped schema/values/update, anti-scope-escape, server-side validation, file-upload REST-only. |
| [Returns / RMA](/api/workflows/admin/returns-rma) | Status moves are constrained — read `availableStatuses` off the request, never the full status catalogue; rules gate eligibility, so reference data must exist before the storefront form works. |
| [EU Withdrawal](/api/workflows/admin/eu-withdrawal) | A compliance record: decline and mark-refunded overwrite each other, marking refunded moves no money, and a failed acknowledgement email is a work item. |

## GraphQL — the Must-Know Rules

- **Separate endpoint:** `POST /api/admin/graphql`, admin token only, **no** storefront key (the shop and admin GraphQL endpoints do not share a schema). Five mutations are let through without a token: `createAdminApiSession`, `verifyTwoFactorAdminApiSession`, `refreshAdminApiSession`, `requestResetAdminPassword` and `resetAdminPassword`.
- **Payload-key rule (most common mistake):** a mutation answers under the payload key of the resource it acts on, not under its own name — `massDeleteAdminAttribute(input: {...}) { adminAttribute { deleted message } }`, `placeOrderAdminCart(input: {...}) { adminCart { orderId } }`. Take the key from the `…Payload` type in the schema; never infer it from the action. Inside the key, `id` is the resource's IRI and is selectable; a mass action touches several records, so its `id` ends in `0`. Read the result fields (`success`, `message`, `orderId`, `cartId`, …) for the values you need.
- **Inputs are camelCase** (`customerId`, `orderId`, `indices`), and each input lists **only** the fields that mutation reads — passing one it does not read is now a validation error rather than being ignored. Custom list filters are explicit per-query arguments; use the names the endpoint page shows.
- **Collections use cursor pagination** (`first` / `after` / `edges { node }` / `pageInfo`); REST uses the `{ data, meta }` envelope instead.
- **Nested lists** (order items, invoice items, addresses) are often **plain JSON**, not connections — query them as bare fields (`items { sku qtyOrdered }`), following the endpoint's docs example.

## How to Read a Flow Page

Every call below links to its **REST** endpoint page for concreteness. The sequence is transport-agnostic — the same flow works over GraphQL with the equivalent query or mutation, and each REST page cross-links to its GraphQL twin. Pick whichever transport your client uses; only the request shape changes, never the order of steps.

Intent → Agent-ask inputs → the flow/diagram → ordered calls (links to the exact endpoint pages) → theory/gotchas. Flow pages own the sequence and the non-obvious behavior; endpoint detail lives on the linked API pages.
