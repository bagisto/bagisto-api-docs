# Shop API - Cart

Manage shopping cart operations for both guest and authenticated customers.

Every operation below acts on **the cart the request is authenticated as**: a signed-in customer's cart for a customer Bearer token, or the guest cart for a guest cart token. None of them takes a cart id — the token in the `Authorization` header picks the cart.

## Create a Cart

Create a new cart session. The payload answers under `cart` and carries the `cartToken` a guest sends on every later cart call; an authenticated customer already has a cart tied to their account.

```graphql
mutation createCart {
  createCart(input: {}) {
    cart {
      id
      cartToken
      itemsCount
      isGuest
    }
  }
}
```

## Add Product to Cart

Add a product to the cart.

```graphql
mutation addItemCart($productId: Int!, $quantity: Int!) {
  addItemCart(input: {
    productId: $productId
    quantity: $quantity
  }) {
    cart {
      id
      itemsCount
      items {
        edges {
          node {
            id
            _id
            productId
            name
            quantity
            price
          }
        }
      }
    }
  }
}
```

**Variables:**
```json
{
  "productId": 1,
  "quantity": 2
}
```

Configurable, downloadable, grouped, bundle and booking products need type-specific fields alongside `productId` — see [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart) for the full input.

## Update Cart Item

Modify the quantity of a cart item.

```graphql
mutation updateItemCart($cartItemId: Int!, $quantity: Int!) {
  updateItemCart(input: {
    cartItemId: $cartItemId
    quantity: $quantity
  }) {
    cart {
      id
      itemsCount
      grandTotal
    }
  }
}
```

## Remove Cart Item

Remove an item from the cart. `removeItemsCart` takes an `itemIds` list to drop several in one call.

```graphql
mutation removeItemCart($cartItemId: Int!) {
  removeItemCart(input: {
    cartItemId: $cartItemId
  }) {
    cart {
      id
      itemsCount
      grandTotal
    }
  }
}
```

Both mutations expect the numeric `_id` of the cart item, not the IRI-style `id`.

## Get Cart

Retrieve full cart details.

```graphql
query cart {
  cart {
    id
    itemsCount
    itemsQty
    grandTotal
    subtotal
    taxTotal
    shippingAmount
    discountAmount
    items {
      edges {
        node {
          id
          _id
          name
          quantity
          price
          total
        }
      }
    }
  }
}
```

## Apply Coupon

Apply a coupon code to the cart.

```graphql
mutation applyCouponCart($couponCode: String!) {
  applyCouponCart(input: {
    couponCode: $couponCode
  }) {
    cart {
      couponCode
      discountAmount
      grandTotal
    }
  }
}
```

## Remove Coupon

Remove the applied coupon.

```graphql
mutation removeCouponCart {
  removeCouponCart(input: {}) {
    cart {
      couponCode
      discountAmount
      grandTotal
    }
  }
}
```

## Related Resources
- [Products](/api/graphql-api/shop/product/)
- [Checkout](/api/graphql-api/shop/checkout)
- [Orders](/api/graphql-api/shop/queries/get-customer-orders)
