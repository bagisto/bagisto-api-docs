---
outline: false
---

# Admin Create-Order Flow

Place an order for a customer from the admin side — the API equivalent of the admin panel's **Create Order** screen. Every request carries an admin bearer token:

```
Authorization: Bearer <accessToken or API token>
```

The flow builds a **draft cart**, fills it, then places it. It is a **strict sequential state machine** keyed by a draft cart the admin owns (`is_active = 0`) — do the steps in order, or a step returns `409` naming what's missing.

## Agent-Ask Inputs

- **Admin credential** — ask the user for either the admin's email and password (sign in with [`POST /api/admin/auth/login`](/api/authentication#_3-admin-apis) and send the `accessToken`) or an API token from *Settings → API Tokens*. Either way it goes in `Authorization: Bearer <token>`. The calling admin's role must hold `sales.orders.create`, or the flow stops at `403`.
- **Server URL** — ask the user for their Bagisto server's base URL (e.g. `https://store.example.com`) and prefix every endpoint path with it. Never assume localhost or a demo domain.

## Flow

```mermaid
flowchart TD
  cust[Pick customer<br/>GET /customers] --> draft[POST draft-carts<br/>returns cartId, is_active=0]
  draft --> items[POST carts/id/items<br/>add products]
  items --> coupon[Optional: apply coupon<br/>POST or DELETE carts/id/coupon]
  coupon --> addr[POST carts/id/addresses<br/>billing + shipping]
  addr --> shipm[GET then POST<br/>carts/id/shipping-methods]
  shipm --> paym[GET then POST<br/>carts/id/payment-methods]
  paym --> place[POST carts/id/place-order<br/>returns orderId]
```

Coupon is optional — apply it after items are in the cart, or skip straight to addresses.

## The 6 Steps (REST)

| # | Step | Call |
|---|------|------|
| 1 | Create a draft cart for the customer | `POST /api/admin/customers/{customer_id}/draft-carts` → returns `cartId` |
| 2 | Add items | `POST /api/admin/carts/{id}/items` |
| 3 | Save billing + shipping addresses | `POST /api/admin/carts/{id}/addresses` |
| 4 | List then set a shipping method | `GET` then `POST /api/admin/carts/{id}/shipping-methods` |
| 5 | List then set a payment method | `GET` then `POST /api/admin/carts/{id}/payment-methods` |
| 6 | Place the order | `POST /api/admin/carts/{id}/place-order` → returns `orderId` |

From step 2 on, `{id}` is the `cartId` step 1 returned. Open the Sales → Orders pages for the exact request bodies. Read the draft cart any time with `GET /api/admin/carts/{id}` (items, totals, addresses, selected methods).

## Theory and Gotchas

- **Sequence is enforced (409).** Calling a step before its prerequisite returns `409` with a message naming what's missing (shipping needs addresses; payment needs shipping; place needs the whole chain). Gate the UI on each prerequisite to avoid round-trips.
- **Permissions are checked first (403).** Every call in this flow needs `sales.orders.create` on the calling admin's role; the customer panels below need `customers.customers`. A token carries no permissions of its own — it acts as the admin it belongs to, and the role is read on every request.
- **Draft-only (403).** These cart endpoints operate only on `is_active = 0` draft carts. Point them at a storefront (active) cart and they return `403`.
- **Add-item is product-type-specific.** The body forwards to add-product, so every type works (simple/configurable/bundle/grouped/downloadable/virtual) — configurable/grouped/bundle/downloadable need their option selections. Update qty with `PUT /carts/{id}/items` (`{ qty: { itemId: newQty } }`); remove with `DELETE /carts/{id}/items/{itemId}`, which carries no body.
- **Booking is blocked (400).** Core ships no booking partial in Create-Order, so booking products are rejected — matches the admin panel.
- **Non-saleable is rejected up front (400)** and the draft cart is **preserved** so you can add a different product. (Adding a non-saleable item and letting totals collect would delete the empty cart — the guard prevents that.)
- **Place accepts only `cashondelivery` / `moneytransfer` (422).** The admin Create-Order screen hardcodes this same restriction; other payment methods are rejected at place time (you can still *list* all supported methods).
- **Addresses** take camelCase keys (`{ billing: { …, useForShipping }, shipping? }`). Prefill from the customer's book: `GET /api/admin/customers/{customer_id}/addresses`.

## Adding Items — Where They Come From (Step 2 In Depth)

Adding items is the richest step. The admin doesn't just type SKUs — the Create-Order screen offers **five ways to find products for the chosen customer**, and each feeds the same add-item call (`POST /api/admin/carts/{id}/items`).

**1. Search the catalog.** [`GET /api/admin/products`](/api/rest-api/admin/catalog/products/list) is the slim Add-Product search (sku / name / price / image / saleable) — the search box on the screen. This is a *different* endpoint from the Products datagrid; it's the picker. Find the product, then add it.

**2–5. Pull from the customer's context.** Four read-only panels surface products the customer already showed interest in, so the admin can one-click add them:

| Panel | Endpoint |
|-------|----------|
| Customer's active (storefront) cart items | `GET /api/admin/customers/{customer_id}/cart-items` |
| Wishlist items | `GET /api/admin/customers/{customer_id}/wishlist-items` |
| Recent order items (last ~5 ordered products) | `GET /api/admin/customers/{customer_id}/recent-order-items` |
| Compare items | `GET /api/admin/customers/{customer_id}/compare-items` |

Each panel returns product rows (id, sku, name, price, image); take the product id and add it via the add-item call. Surface all five as tabs/panels next to the cart so the admin can build the order from search **and** the customer's own cart/wishlist/recent/compare lists.

**Add / update / remove:**

- Add: `POST /api/admin/carts/{id}/items` — the body forwards to add-product, so every type works (configurable / grouped / bundle / downloadable need their option selections).
- Update qty: `PUT /api/admin/carts/{id}/items` (`{ qty: { itemId: newQty } }`).
- Remove: `DELETE /api/admin/carts/{id}/items/{item_id}` (no body).

## GraphQL Variant

Every cart mutation answers under the payload key `adminCart`, whatever the action — the key follows the resource, not the step. Read the action's own result fields (`cartId`, `orderId`, `incrementId`, `grandTotal`, `success`, `message`); `id` is also selectable and returns the cart's IRI.

Step 1 — create the draft cart:

```graphql
mutation CreateDraftCart($input: createAdminCartInput!) {
  createAdminCart(input: $input) {
    adminCart {
      id
      cartId
      customerId
      success
      message
    }
  }
}
```

```json
{
  "input": {
    "customerId": 1
  }
}
```

Step 6 — place the order:

```graphql
mutation PlaceOrder($input: placeOrderAdminCartInput!) {
  placeOrderAdminCart(input: $input) {
    adminCart {
      orderId
      incrementId
      grandTotal
      success
      message
    }
  }
}
```

```json
{
  "input": {
    "cartId": 42
  }
}
```

The intermediate cart mutations — `addItemAdminCart`, `updateItemsAdminCart`, `removeItemAdminCart`, `applyCouponAdminCart`, `removeCouponAdminCart`, `saveAddressAdminCart`, `setShippingMethodAdminCart` and `setPaymentMethodAdminCart` — all answer under the same `adminCart` key and return the updated cart alongside `success` and `message`.

## What the Payload `id` Means

A mutation payload's `id` is the IRI of the resource the mutation acted on, not a database key: `createAdminCart` and the cart writes return `/api/admin/carts/{id}`, which is the same `{id}` the later REST calls take. Use `cartId` and `orderId` when you need the numeric value.

## Status Codes to Handle

Every call below links to its **REST** endpoint page for concreteness. The sequence is transport-agnostic — the same flow works over GraphQL with the equivalent query or mutation, and each REST page cross-links to its GraphQL twin. Pick whichever transport your client uses; only the request shape changes, never the order of steps.

`200/201` success · `401` unauthenticated · `403` forbidden · `404` cart/customer not found · `409` wrong step order (e.g. shipping before addresses) · `422` validation (e.g. below minimum order amount, unsupported payment method).
