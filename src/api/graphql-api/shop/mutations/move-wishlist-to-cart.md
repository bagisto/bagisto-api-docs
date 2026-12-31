---
outline: false
examples:
  - id: move-wishlist-to-cart-basic
    title: Move Wishlist Item to Cart
    description: Move a wishlist item to the shopping cart and remove it from the wishlist.
    query: |
      mutation moveToCartWishlist($input: moveToCartWishlistInput!) {
        moveToCartWishlist(input: $input) {
          wishlist {
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "wishlistItemId": 77,
          "quantity": 2
        }
      }
    response: |
      {
        "data": {
          "moveToCartWishlist": {
            "wishlist": {
              "message": "Item moved to cart successfully"
            }
          }
        }
      }
    commonErrors:
      - error: UNAUTHENTICATED
        cause: Missing or invalid Bearer token
        solution: Login and provide a valid customer authentication token
      - error: ITEM_NOT_FOUND
        cause: Wishlist item does not exist
        solution: Use a valid wishlist item numeric _id
      - error: You are not authorized to access this resource.
        cause: The record belongs to another customer
        solution: Use an id from this customer's own list
      - error: INVALID_QUANTITY
        cause: Quantity is less than 1 or invalid
        solution: Provide a positive integer quantity
      - error: OPTIONS_REQUIRED
        cause: Configurable product requires options to be selected
        solution: Provide the required product options when moving configurable products

  - id: move-wishlist-to-cart-default-qty
    title: Move Wishlist Item to Cart - Default Quantity
    description: Move a wishlist item to the cart with the default quantity of 1 by omitting the quantity field.
    query: |
      mutation moveToCartWishlist($input: moveToCartWishlistInput!) {
        moveToCartWishlist(input: $input) {
          wishlist {
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "wishlistItemId": 68
        }
      }
    response: |
      {
        "data": {
          "moveToCartWishlist": {
            "wishlist": {
              "message": "Item moved to cart successfully"
            }
          }
        }
      }
    commonErrors:
      - error: ITEM_NOT_FOUND
        cause: Wishlist item does not exist
        solution: Use a valid wishlist item numeric _id
---

# Move a Wishlist Item to the Cart

## About

The `moveToCartWishlist` mutation moves a product from the customer's wishlist directly into their shopping cart. Use this mutation to:

- Implement "Move to Cart" buttons on the wishlist page
- Convert saved-for-later items into active cart items
- Streamline the purchase flow from wishlist to checkout

The item is removed from the wishlist after it is successfully added to the cart.

The payload answers under **`wishlist`** — the key follows the mutation's resource suffix — but the data it carries is the **updated cart**, so a client can re-render the cart from the response without a follow-up read.

To move items the other way, from the cart back to the wishlist, use `moveItemsToWishlistCart`, whose payload answers under `cart`.

## Authentication

This mutation requires customer authentication:

- **Authenticated customers**: Provide a valid customer authentication token in the `Authorization` header. Obtain this token via the [Customer Login API](/api/graphql-api/shop/mutations/customer-login).

```
Authorization: Bearer <accessToken>
```

## Arguments

| Argument | Type | Description |
|----------|------|-------------|
| `wishlistItemId` | `Int!` | The numeric `_id` of the wishlist item to move (not the IRI). |
| `quantity` | `Int` | Number of units to add to cart. Defaults to `1` if omitted. |
| `clientMutationId` | `String` | Optional client-side mutation identifier for tracking. |

## Possible Returns

The payload key is `wishlist`, and the data under it is the cart the item landed in. These are the fields worth selecting; the full cart shape is documented on [Get Cart](/api/graphql-api/shop/queries/get-cart).

| Field | Type | Description |
|-------|------|-------------|
| `wishlist.id` | `ID!` | IRI-style cart identifier. |
| `wishlist._id` | `Int` | Numeric cart id. |
| `wishlist.message` | `String` | Result message confirming the move. |
| `wishlist.success` | `Boolean` | Whether the move succeeded. |
| `wishlist.itemsCount` | `Int` | Line items in the cart after the move. |
| `wishlist.items` | `CartItemCursorConnection` | The cart's items, including the one just moved. |
| `wishlist.grandTotal` | `Float` | Recalculated grand total. |
| `wishlist.formattedGrandTotal` | `String` | The same total, currency-formatted. |
| `wishlist.cartToken` | `String` | Token identifying the cart. |
