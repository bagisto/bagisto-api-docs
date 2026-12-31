---
outline: false
examples:
  - id: admin-catalog-product-inventories-list
    title: List the Inventory of a Product per Source
    description: Cursor connection of per-source inventory rows for a product.
    query: |
      query Inventories($productId: Int!) {
        adminCatalogProductInventories(productId: $productId) {
          edges {
            cursor
            node {
              _id
              sourceId
              sourceCode
              sourceName
              qty
            }
          }
          pageInfo {
            hasNextPage
            hasPreviousPage
            startCursor
            endCursor
          }
          totalCount
        }
      }
    variables: |
      {
        "productId": 12
      }
    response: |
      {
        "data": {
          "adminCatalogProductInventories": {
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "_id": 14,
                  "sourceId": 1,
                  "sourceCode": "default",
                  "sourceName": "Default",
                  "qty": 25
                }
              }
            ],
            "pageInfo": {
              "hasNextPage": false,
              "hasPreviousPage": false,
              "startCursor": "MA==",
              "endCursor": "MA=="
            },
            "totalCount": 1
          }
        }
      }

---

# List the Inventory of a Product per Source (GraphQL)

Equivalent to [`GET /api/admin/catalog/products/{product_id}/inventories`](/api/rest-api/admin/catalog/products/inventories-list).

Permission: `catalog.products.edit` — reading a product's inventory needs the edit permission, not only `catalog.products`.

## Operation

| Operation | Type |
|-----------|------|
| `adminCatalogProductInventories(productId: Int!)` | Query (cursor) |

## Arguments

| Arg | Type | Notes |
|-----|------|-------|
| `productId` | `Int!` | Required, and the only argument the field takes. |
