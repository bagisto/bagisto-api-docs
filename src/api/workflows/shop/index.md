---
outline: false
---

# Shop Workflows

The storefront call-sequences — how a client chains the Shop API (`/api/shop/*` REST + `POST /api/graphql`) to build a customer-facing store. Every request carries the `X-STOREFRONT-KEY`; customer-scoped steps add `Authorization: Bearer <accessToken>`.

## Prerequisite Inputs for the AI Agent

Ask the user for these once, before any Shop call — they apply to every flow below, so the individual flow pages do not repeat them:

- **Storefront key** — send it on every Shop request. Never invent it.
- **Server URL** — the Bagisto server's base URL (e.g. `https://store.example.com`); prefix every endpoint path with it. Never assume localhost or a demo domain.
- **Customer credentials** *(only for the account area)* — needed to obtain a customer access token via login. The access token is short-lived, so the client also has to store the refresh token that comes with it and exchange it when a request reports an expired access token.

Before building, read [Authentication](/api/authentication) — the credential model, the access-token and refresh-token pair, and what a guest cart token stands in for — then skim this Storefront overview for the surface you are about to work on.

## Start Here

- **[Build a Storefront](/api/workflows/shop/build-a-storefront)** — the complete blueprint: every screen (homepage, catalog, product detail, CMS, themes, account) mapped to its API. Read this first for the whole picture, then drill into a focused flow below.

## Focused Flows

| Workflow | What it covers |
|----------|----------------|
| [Browse & Filter Catalog](/api/workflows/shop/browse-and-filter-catalog) | Categories, attributes, product listing with filters + sort + pagination, product detail |
| [Cart](/api/workflows/shop/cart) | Guest vs customer cart, add/update items, coupons, **merge on login** |
| [Checkout](/api/workflows/shop/checkout) | Addresses → shipping → payment methods → place order, with saved-address reuse |
| [Customer Account](/api/workflows/shop/customer-account) | Profile, addresses, orders, invoices, downloadable, reviews, wishlist, compare |
| [Returns / RMA](/api/workflows/shop/returns-rma) | Returnable items → reason → create return → track / message / cancel-reopen-close |
| [EU Withdrawal](/api/workflows/shop/eu-withdrawal) | File a right-of-withdrawal (customer or guest) → track |
| [GDPR Requests](/api/workflows/shop/gdpr) | Raise (delete/update) → list → view → revoke → delete (admin-gated) |

## Guest vs Customer

The storefront key alone covers the catalog and a handful of open forms. A **guest can still place a full order**: create a cart (REST `POST /api/shop/cart` with no `Authorization` header, or the `createCart` mutation), take the `cartToken` from the answer, send it as `Authorization: Bearer <cartToken>`, and drive cart and checkout without signing in. A signed-in customer additionally unlocks the account area (orders, addresses, wishlist, returns) and lets a guest cart be **merged** into their own at login.

## How to Read a Flow Page

Every call below links to its **REST** endpoint page for concreteness. The sequence is transport-agnostic — the same flow works over GraphQL with the equivalent query or mutation, and each REST page cross-links to its GraphQL twin. Pick whichever transport your client uses; only the request shape changes, never the order of steps.

Intent → Prerequisites → **Mermaid dependency diagram** → ordered call table (links to the exact endpoint pages) → flow notes → customize hook. Flow pages own the sequence; endpoint detail lives on the linked API pages. The prerequisite inputs above are assumed on every flow page and not repeated.
