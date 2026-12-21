---
outline: false
---

# Cart Workflow (Shop)

Build a cart for a guest or a signed-in customer: create or read the cart, add and update items, apply coupons, and merge a guest cart into the customer's cart at login.

## Prerequisites

- A valid storefront key ([Setup](/api/setup), [Authentication](/api/authentication)).
- A bearer token identifying **whose** cart you are working on — a guest cart token, or a customer access token from [login](/api/rest-api/shop/customers/customer-login). Every cart call reads the cart of the bearer; there is no `cartId` parameter that selects someone else's cart.

**When does a merge happen?** A guest adds items to a guest cart, then decides to sign in. On login you pass the guest cart token, or call merge afterwards, and the guest cart's items move into the customer's own cart so nothing is lost.

## Dependency Diagram

```mermaid
flowchart TD
  key[Storefront key<br/>ask user] --> who{Customer<br/>signed in?}
  who -- guest --> gcart[POST cart<br/>returns cartToken]
  who -- customer --> login[POST customer login<br/>returns accessToken]
  gcart --> add[POST cart/items]
  add --> decide{Guest signs<br/>in later?}
  decide -- yes --> merge[POST cart/merge<br/>with guest_cart_token]
  decide -- no --> upd
  login --> merge
  merge --> upd[PUT cart/items/id]
  add --> coupon[POST cart/coupon]
  upd --> read[GET cart]
  coupon --> read
```

## Ordered Call Table

| # | Step | Endpoint | Depends on | Note |
|---|------|----------|-----------|------|
| 1 | Create a guest cart | [POST create-cart](/api/rest-api/shop/cart/create-cart) · GraphQL `createCart` | storefront key | Guest path only. Sent **without** an `Authorization` header it returns a `cartToken`; send that as the Bearer from here on |
| 2 | Customer login | [POST login](/api/rest-api/shop/customers/customer-login) | storefront key | Customer path. Pass `guest_cart_token` here to merge in the same step |
| 3 | Merge a guest cart | [POST merge-cart](/api/rest-api/shop/cart/merge-cart) · GraphQL `mergeCart` | a customer access token **and** the guest's cart token | Takes `guest_cart_token`; a bare `cart_id` is not enough, and must match the token when sent |
| 4 | Add an item | [POST add-to-cart](/api/rest-api/shop/cart/add-to-cart) · GraphQL `addItemCart` | a cart (guest token or customer token) | Same call on both paths |
| 5 | Update an item's quantity | [PUT update-cart-item](/api/rest-api/shop/cart/update-cart-item) · GraphQL `updateItemCart` | an item in the cart | The cart item id goes in the path, so the body carries only `quantity` |
| 6 | Remove an item | [DELETE remove-cart-item](/api/rest-api/shop/cart/remove-cart-item) · GraphQL `removeItemCart` | an item in the cart | Several at once: the mass-delete call, or `removeItemsCart` |
| 7 | Apply a coupon | [POST apply-coupon](/api/rest-api/shop/cart/apply-coupon) · GraphQL `applyCouponCart` | an item in the cart | Remove with [remove-coupon](/api/rest-api/shop/cart/remove-coupon) / `removeCouponCart` |
| 8 | Read the cart | [GET get-cart](/api/rest-api/shop/cart/get-cart) · GraphQL `cart` | any cart call | Totals, items, applied coupon, addresses, selected methods |

## The Cart Surface

Every cart call lives under one path, keyed by the bearer rather than by an id:

| Action | Call |
|---|---|
| Create a cart | `POST /api/shop/cart` |
| Read the cart | `GET /api/shop/cart` |
| Add an item | `POST /api/shop/cart/items` |
| Update an item | `PUT /api/shop/cart/items/{id}` |
| Remove an item | `DELETE /api/shop/cart/items/{id}` |
| Remove several items | `POST /api/shop/cart/items/mass-delete` |
| Move items to the wishlist | `POST /api/shop/cart/items/move-to-wishlist` |
| Apply / remove a coupon | `POST` / `DELETE /api/shop/cart/coupon` |
| Merge a guest cart | `POST /api/shop/cart/merge` |
| Estimate shipping | `POST /api/shop/cart/estimate-shipping` |

`POST /api/shop/cart` does double duty: without an `Authorization` header it **creates** a guest cart and returns its `cartToken`; with a customer access token it returns that customer's active cart, creating one if there is none. Reading the cart is `GET /api/shop/cart` — a `GET` and a `POST` on the same path mean different things, so check the verb.

Status codes within the cart: `GET /api/shop/cart` answers `200`. The `PUT` and the two `DELETE` calls answer `200` with the cart. Every other cart call answers `201`.

> **GraphQL equivalents:** each step has a mutation, and they all answer under the payload key `cart` — `addItemCart(input: {...}) { cart { ... } }`. Reading the cart is the `cart` query, which takes no arguments and returns the `Cart` type. One exception to the key: `moveItemsToWishlistCart` answers under `cart`, because it acts on the cart, while `moveToCartWishlist` answers under `wishlist`. Never infer the key from the direction of the data.

## Moving Items to the Wishlist

Moving items out of the cart still takes `itemIds` and `quantities` in the body, so several items move in one call, as the storefront does. Moving the other way — a wishlist item into the cart — is the wishlist's own call, `POST /api/shop/wishlists/{id}/move-to-cart`, which takes only `quantity` in the body (`1` when omitted) and answers `201`.

## End-to-End Sequence

- **Guest:** create a cart → add items → apply a coupon → read the cart.
- **Guest who then signs in:** create a cart → add items → login (passing `guest_cart_token`) → read the cart. Use the merge call instead when the sign-in already happened.

Follow each linked endpoint page for the exact request and response body.

## Customize

Every call above links to its **REST** endpoint page for concreteness. The sequence is transport-agnostic — the same flow works over GraphQL with the equivalent query or mutation, and each REST page cross-links to its GraphQL twin. Pick whichever transport your client uses; only the request shape changes, never the order of steps.

To change cart behaviour on the server, see [Customization → Shop](/api/workflows/customization/).
