---
outline: false
apiType: rest
---

# Compare Items

The Compare Items menu lets a logged-in customer build a side-by-side comparison list of products. A customer can list their compare items, read a single one, add a product, remove one item, or clear the whole list.

## When a client uses this

The comparison list is per customer and, unlike the wishlist, is **not scoped to a channel** — the same rows come back everywhere. Guests cannot hold one.

Reads identify the compared product by **path reference** (`/api/shop/products/126`), not as a nested object, so a comparison table fetches those products separately to get their names, prices, and attribute values. The GraphQL compare query returns them nested in a single request.

There is no toggle here as there is for the wishlist: adding a product that is already on the list is rejected, and removal addresses the comparison row's own ID.

## Building a Comparison Table

A comparison row carries `id`, timestamps, and path references to the product and customer — no product data at all. The table itself is built in two steps: list the rows here, take the numeric id from the end of each `product` path, then fetch those products for their names, prices, images, and attribute values.

Fetch the products in one call rather than one per row: the product listing accepts filters, so a single request can return the whole comparison set. The attribute values that make up the table's rows come from each product's detail payload.

The API sets no ceiling on how many products a customer may compare. A readable table usually tops out around four columns, so cap it client-side.

## Adding and Removing

Adding a product that is already on the list is rejected with `422` and the message `This product is already in your comparison list` — expected on a double tap, and worth treating as "already added" rather than surfacing as an error. There is no toggle endpoint, so a control that both adds and removes has to track the row id and call Delete itself.

Delete addresses the **comparison row** id, not the product id, and answers `204` with no body. Clearing the whole list is a single `DELETE` on the collection that answers `200` with a `deletedCount`, and it is safe to repeat on an already-empty list.

## Flags on the Catalog

Product listing and detail responses carry an `isInCompare` flag per product, so a catalog grid can show which items are already being compared without reading this menu first. It is `0` for guests. Unlike its wishlist counterpart it is not channel-scoped, matching the comparison list itself.

## Operations in this menu

| Operation | Method & Path | Description |
|-----------|---------------|-------------|
| [List Compare Items](/api/rest-api/shop/compare/list) | `GET /api/shop/compare-items` | List the customer's compare items. |
| [Get a Compare Item](/api/rest-api/shop/compare/get) | `GET /api/shop/compare-items/{id}` | A single compare item. |
| [Add a Product to Compare List](/api/rest-api/shop/compare/create) | `POST /api/shop/compare-items` | Add a product to the compare list. |
| [Remove a Compare Item](/api/rest-api/shop/compare/delete) | `DELETE /api/shop/compare-items/{id}` | Remove one item. |
| [Delete All Compare Items](/api/rest-api/shop/compare/delete-all) | `DELETE /api/shop/compare-items` | Clear the whole compare list. |
| [List the Comparable Attributes](/api/rest-api/shop/compare/compare-attributes) | `GET /api/shop/compare-attributes` | The attributes marked comparable — the rows of a comparison table. |

Every route is hyphenated — `compare-items`, not `compare_items`. Clearing the list is a `DELETE` on the collection path, so it shares its URL with the listing `GET` and is told apart only by the method.

The last of these, `GET /api/shop/compare-attributes`, returns the attributes marked comparable — the rows of a comparison table — in the requested locale.

All Compare Items endpoints require the storefront key and a customer Bearer token — see [Authentication](/api/rest-api/authentication).
