---
outline: false
examples:
  - id: admin-create-draft-cart
    title: Create an Empty Draft Cart for a Customer
    description: Bootstrap an empty admin draft cart for a customer (Create-Order entry).
    query: |
      mutation CreateAdminCart($input: createAdminCartInput!) {
        createAdminCart(input: $input) {
          adminCart {
            cartId
            customerId
            success
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "customerId": 19
        }
      }
    response: |
      {
        "data": {
          "createAdminCart": {
            "adminCart": {
              "cartId": 412,
              "customerId": 19,
              "success": true,
              "message": "Draft cart created."
            }
          }
        }
      }
---

# Create an Empty Draft Cart for a Customer (GraphQL)

Customer-nested Create-Order entry point. Creates an empty admin draft cart
(`is_active = 0`) for the customer and returns its **`cartId`** — the integer
handle you pass to every cart-keyed write mutation
(`addItemAdminCart`, `saveAddressAdminCart`, `setShippingMethodAdminCart`,
`setPaymentMethodAdminCart`, `placeOrderAdminCart`) as their `cartId` input.

### Reading the identifiers

The payload answers under `adminCart`, so its `id` is the cart's IRI,
`/api/admin/carts/<cartId>`. **`cartId`** is the same cart as a plain integer —
the form every cart-keyed mutation takes — alongside `customerId`, `success`
and `message`.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `createAdminCart(input: createAdminCartInput!)` | Mutation | Bootstrap a fresh draft cart for a customer |

## Input

| Field | Type | Notes |
|-------|------|-------|
| `customerId` | `Int!` | The customer the order is being created for. |

Distinct from `reorderAdminOrder` (which seeds the cart from an existing
order's items).

See the [Customers overview](/api/graphql-api/admin/customers/) for how the Create-Order flow fits together.

## Errors

| GraphQL `errors[]` cause | Notes |
|--------------------------|-------|
| Customer not found | Returned for an unknown / `0` `customerId` |
| Unauthenticated | Missing admin Bearer token |
| Draft cart could not be created | Bubbles up the underlying error message |
