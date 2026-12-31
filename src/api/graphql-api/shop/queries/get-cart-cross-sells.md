---
outline: false
examples:
  - id: get-cart-cross-sells
    title: List Cross-Sell Products for the Current Cart
    description: Retrieve the cross-sell products configured for the items in the cart the bearer token identifies.
    query: |
      query cartCrossSells($first: Int) {
        cartCrossSells(first: $first) {
          totalCount
          edges {
            node {
              _id
              sku
              name
              price
              formattedPrice
              baseImageUrl
            }
          }
        }
      }
    variables: |
      {
        "first": 5
      }
    response: |
      {
        "data": {
          "cartCrossSells": {
            "totalCount": 2,
            "edges": [
              {
                "node": {
                  "_id": 229,
                  "sku": "ACME-SOCKS-001",
                  "name": "Acme Cotton Socks",
                  "price": 12.5,
                  "formattedPrice": "$12.50",
                  "baseImageUrl": "https://api-demo.bagisto.com/storage/product/229/XaW3Oqh8DEq6qm4JwNJ7x9EnhjW9CllTuiJthBpX.webp"
                }
              },
              {
                "node": {
                  "_id": 232,
                  "sku": "ACME-LACES-001",
                  "name": "Acme Spare Laces",
                  "price": 4,
                  "formattedPrice": "$4.00",
                  "baseImageUrl": "https://api-demo.bagisto.com/storage/product/232/2HCv4W2RyB7zFHKanwiZiv1WpMO0sP96oklzJ3RK.webp"
                }
              }
            ]
          }
        }
      }
    commonErrors:
      - error: Authentication token is required
        cause: No Bearer token was sent, so there is no cart to read cross-sells for
        solution: Send the guest cart token or the customer token in the Authorization header
      - error: Invalid or expired authentication token
        cause: The Bearer token does not resolve to an active cart
        solution: Create a new cart and use the token it returns

  - id: get-cart-cross-sells-empty
    title: Read the Cross-Sells of an Empty Cart
    description: An empty cart has no items to recommend against, so the connection comes back empty.
    query: |
      query cartCrossSells {
        cartCrossSells {
          totalCount
          edges {
            node {
              _id
              sku
            }
          }
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "cartCrossSells": {
            "totalCount": 0,
            "edges": []
          }
        }
      }
---

# List Cross-Sell Products for the Current Cart

## About

The `cartCrossSells` query returns the cross-sell products configured for the items in the cart the Bearer token identifies. Cross-sells are the "goes well with this" products an admin links to a product in the catalog; the storefront renders them underneath the cart.

Two rules shape the result:

- **Products already in the cart are left out.** A cross-sell that the shopper has added is not recommended again.
- **The list is capped by configuration.** The store's *Catalog → Products → Cart view page configuration → Allowed number of Cross-Sell Products* setting decides how many rows the query collects before pagination is applied.

An empty cart has nothing to recommend against, so it returns an empty connection rather than an error.

## Authentication

This query reads the cart of the Bearer token, so one is required — either a **guest cart token** or a **customer token**. Send it with the storefront key:

```
Authorization: Bearer <cartToken|accessToken>
X-STOREFRONT-KEY: <storefrontKey>
```

A customer token resolves to that customer's active cart. See the [Authentication](/api/graphql-api/authentication) page, and [Customer Login](/api/graphql-api/shop/mutations/customer-login) for obtaining a customer token.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `first` | `Int` | ❌ No | Returns the first n elements from the list. |
| `last` | `Int` | ❌ No | Returns the last n elements from the list. |
| `before` | `String` | ❌ No | Returns the elements that come before the given cursor. |
| `after` | `String` | ❌ No | Returns the elements that come after the given cursor. |

See [Pagination](/api/graphql-api/pagination) for how the cursor arguments combine.

## Possible Returns

`cartCrossSells` returns a `CartCrossSellCursorConnection`, so the product summaries sit behind `edges { node { … } }`.

| Field | Type | Description |
|-------|------|-------------|
| `totalCount` | `Int!` | Number of cross-sell products collected for the cart. |
| `pageInfo.hasNextPage` | `Boolean!` | Whether another page follows. |
| `pageInfo.hasPreviousPage` | `Boolean!` | Whether a page precedes this one. |
| `pageInfo.startCursor` | `String` | Cursor of the first edge on this page. |
| `pageInfo.endCursor` | `String` | Cursor of the last edge on this page. |
| `edges.cursor` | `String!` | Cursor of this edge. |
| `edges.node.id` | `ID!` | IRI identifier of the cross-sell entry. |
| `edges.node._id` | `Int` | Numeric product ID of the recommended product. |
| `edges.node.sku` | `String` | Product SKU. |
| `edges.node.name` | `String` | Product name. |
| `edges.node.price` | `Float` | Raw product price. |
| `edges.node.formattedPrice` | `String` | Price formatted in the cart's currency. |
| `edges.node.baseImageUrl` | `String` | URL of the product's base image. |

The node carries a product **summary**, not the full product. Read the numeric `_id` and fetch the rest with [Get Product](/api/graphql-api/shop/queries/get-product) when a recommendation card needs more than name, price and image.

## Error Handling

### No Cart Token

```json
{
  "errors": [
    {
      "message": "Authentication token is required",
      "path": ["cartCrossSells"]
    }
  ]
}
```

### Token Does Not Resolve to a Cart

```json
{
  "errors": [
    {
      "message": "Invalid or expired authentication token",
      "path": ["cartCrossSells"]
    }
  ]
}
```

## Related Resources

- [Get Cart](/api/graphql-api/shop/queries/get-cart) — the cart these recommendations are built from
- [Get Product](/api/graphql-api/shop/queries/get-product) — full detail for a recommended product
- [Cart Workflow](/api/workflows/shop/cart) — where the cross-sell call fits in a cart page
- [Pagination](/api/graphql-api/pagination) — cursor arguments shared by every connection
