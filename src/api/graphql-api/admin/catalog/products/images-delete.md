---
outline: false
examples:
  - id: admin-catalog-product-image-delete
    title: Delete a Product Image
    description: Removes the DB row and the file on storage.
    query: |
      mutation DeleteImage($input: deleteAdminCatalogProductImageInput!) {
        deleteAdminCatalogProductImage(input: $input) {
          adminCatalogProductImage { id success message }
        }
      }
    variables: |
      {
        "input": {
          "id": "/api/admin/catalog/products/12/images/47"
        }
      }
    response: |
      {
        "data": {
          "deleteAdminCatalogProductImage": {
            "adminCatalogProductImage": {
              "id": "/api/admin/catalog/products/12/images/47",
              "success": true,
              "message": "Product image deleted successfully."
            }
          }
        }
      }
---

# Delete a Product Image (GraphQL)

Equivalent to [`DELETE /api/admin/catalog/products/{product_id}/images/{id}`](/api/rest-api/admin/catalog/products/images-delete).

## Operation

| Operation | Type |
|-----------|------|
| `deleteAdminCatalogProductImage` | Mutation |

## Input

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `productId` | `Int!` | yes | Parent product ID. |
| `id` | `ID!` | yes | Image resource IRI. |
