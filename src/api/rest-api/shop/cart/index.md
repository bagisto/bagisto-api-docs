---
outline: false
apiType: rest
---

# Cart

The Cart menu is the shopping basket: create a cart, add and update items, remove items, and apply or remove a coupon. Every response returns the up-to-date cart with its items and recalculated totals, so a client never needs a separate refresh call after a change.

## The cart token

A cart is identified by a **cart token**. `POST /api/shop/cart` with no `Authorization` header creates a guest cart and returns its `cartToken`; send that back as `Authorization: Bearer <cartToken>` on every subsequent cart request (and into checkout). Called with a customer token instead, the same endpoint returns that customer's active cart, creating one when there is none, and the cart operations then act on the customer's cart.

## Coupons

Apply a coupon code to discount the cart, or remove it to revert. The cart totals in the response reflect the coupon immediately.

## Merging a guest cart

When a shopper builds a cart as a guest and then logs in, merge the guest cart into their customer cart so nothing is lost. Call [Merge a Guest Cart into the Customer Cart](/api/rest-api/shop/cart/merge-cart) with the **customer** Bearer token and the guest cart's `guest_cart_token`: items with the same product and type have their quantities added, other items are copied over, the guest cart is deactivated, and the response is the up-to-date customer cart. Merge requires an authenticated customer (`401` for a guest) and a valid guest cart token (`404` otherwise).

## Where the Item Id Goes

A cart line is addressed by the **cart line** id from `items[].id`, never by the product id. Update and remove take it as the `{id}` **path parameter**; the bulk routes take a list of the same ids in the body:

| Call | Item id | Body fields |
|------|---------|-------------|
| Add to cart | — | `productId` (required), `quantity`, plus the fields the product's type needs |
| Change a quantity | `{id}` in the path | `quantity` (required) |
| Remove one item | `{id}` in the path | none |
| Remove several items | in the body | `itemIds` (array) |
| Apply coupon | — | `couponCode` — not `code` |
| Remove coupon | — | none |
| Merge cart | — | `guest_cart_token` (required), optional `cart_id` |

An id that names no line on the cart answers `400`, not a silent success, so a wrong id is reported rather than ignored.

## What Comes Back

Every call returns the whole recalculated cart: `items` with per-line prices and totals, the `subtotal` / `taxAmount` / `shippingAmount` / `grandTotal` family with `formatted*` twins, the applied `couponCode`, and the checkout fields (`billingAddress`, `shippingAddress`, `paymentMethod`, `selectedShippingRate`) that fill in during checkout. Writes add `success` and `message` on top.

Because the payload is the full cart, re-render from the response — a follow-up read is never needed after a write.

## Empty Carts and Failed Writes

Removing the last line leaves an **empty cart**, not a deleted one: the same `cartToken` keeps working and the shopper can carry on adding. A coupon the cart does not qualify for is rejected with `400` rather than applied silently, so branch on the status code.

## Operations

The surface uses the method that matches the operation: `GET` reads the cart, `POST` creates it and adds to it, `PUT` changes a line's quantity, and `DELETE` removes a line or the coupon. The cart itself is still identified by the token in the `Authorization` header rather than by a path parameter — only the cart **line** id appears in a path.

| Operation | Method & Path | Description |
|-----------|---------------|-------------|
| [Create a Cart](/api/rest-api/shop/cart/create-cart) | `POST /api/shop/cart` | Start a cart and receive its token. |
| [Get the Cart](/api/rest-api/shop/cart/get-cart) | `GET /api/shop/cart` | Read the cart with its items and totals. |
| [Add a Product to the Cart](/api/rest-api/shop/cart/add-to-cart) | `POST /api/shop/cart/items` | Add a product of any type. |
| [Change the Quantity of a Cart Item](/api/rest-api/shop/cart/update-cart-item) | `PUT /api/shop/cart/items/{id}` | Change an item's quantity. |
| [Remove Cart Item](/api/rest-api/shop/cart/remove-cart-item) | `DELETE /api/shop/cart/items/{id}` | Remove one item. |
| [Upload a File for a Customizable Option](/api/rest-api/shop/cart/upload-customizable-file) | `POST /api/shop/customizable-option-files` | Attach a file to a customizable option. |
| [Apply a Coupon to the Cart](/api/rest-api/shop/cart/apply-coupon) | `POST /api/shop/cart/coupon` | Apply a coupon code. |
| [Remove the Coupon from the Cart](/api/rest-api/shop/cart/remove-coupon) | `DELETE /api/shop/cart/coupon` | Remove the applied coupon. |
| [Merge a Guest Cart into the Customer Cart](/api/rest-api/shop/cart/merge-cart) | `POST /api/shop/cart/merge` | Merge a guest cart into the customer's cart after login. |
| [Move Cart Items to the Wishlist](/api/rest-api/shop/cart/move-to-wishlist) | `POST /api/shop/cart/items/move-to-wishlist` | Move one or more cart lines to the customer's wishlist. |
| [List Cross-Sell Products for the Current Cart](/api/rest-api/shop/cart/cross-sells) | `GET /api/shop/cart/cross-sells` | The cross-sell products of what is already in the cart. |
| [Estimate Shipping and Tax for the Cart](/api/rest-api/shop/cart/estimate-shipping) | `POST /api/shop/cart/estimate-shipping` | Shipping rates and tax for a country, state and postcode, before checkout. |

There is also `POST /api/shop/cart/items/mass-delete`, which takes an `itemIds` list and removes several lines in one call — it is covered on [Remove Cart Item](/api/rest-api/shop/cart/remove-cart-item).

`GET /api/shop/cart` answers `200`. `PUT /api/shop/cart/items/{id}`, `DELETE /api/shop/cart/items/{id}` and `DELETE /api/shop/cart/coupon` answer `200` with the updated cart; every other cart call answers `201`.

Every one of these returns the **updated cart** as a bare object, so a client can re-render from the response without a follow-up read.

All Cart endpoints require the storefront key and a cart token (issued by Create Cart) — see [Authentication](/api/rest-api/authentication).
