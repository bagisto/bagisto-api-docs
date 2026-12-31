---
outline: false
examples:
  - id: admin-catalog-product-video-delete
    title: Delete a Product Video
    description: Removes the DB row and the file on storage. The payload carries only the removed id, a success flag and the confirmation message.
    query: |
      mutation DeleteVideo($input: deleteAdminCatalogProductVideoInput!) {
        deleteAdminCatalogProductVideo(input: $input) {
          adminCatalogProductVideo { _id success message }
        }
      }
    variables: |
      {
        "input": {
          "id": "/api/admin/catalog/products/12/videos/8"
        }
      }
    response: |
      {
        "data": {
          "deleteAdminCatalogProductVideo": {
            "adminCatalogProductVideo": {
              "_id": 8,
              "success": true,
              "message": "Product video deleted successfully."
            }
          }
        }
      }
---

# Delete a Product Video (GraphQL)

Deletes one video of a product: the `product_videos` row and the stored file both go. Equivalent to [`DELETE /api/admin/catalog/products/{product_id}/videos/{id}`](/api/rest-api/admin/catalog/products/videos-delete).

Unlike [uploading](./videos-upload.md), deleting carries no binary payload, so it works over GraphQL.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `deleteAdminCatalogProductVideo(input:)` | Mutation | Delete a product video |

## Input

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | `ID!` | yes | The video's IRI — `/api/admin/catalog/products/{product_id}/videos/{id}` — or a bare numeric video id. The server reads the trailing segment either way. |
| `clientMutationId` | `String` | no | Echoed back unchanged. |

The parent product is resolved from the video row itself, so the `product_id` in the IRI is informational — a numeric video id alone is enough.

## Payload

The payload answers under **`adminCatalogProductVideo`**, but only three of that type's fields are set on a delete:

| Field | Value |
|-------|-------|
| `_id` | The removed video's id. |
| `success` | `true`. |
| `message` | `"Product video deleted successfully."` |

`productId`, `path`, `position` and `url` are **`null`** — the delete result is built fresh rather than read back from the row that no longer exists. Select `_id` for the removed id; the result carries no `productId`, so capture the video's details with the product detail query before deleting if you need them.

## Side effects

- The file is removed from the public disk as well as the row.
- `catalog.product.update.before` and `catalog.product.update.after` fire around the delete, so product reindexing and cache invalidation run as they do for any product edit.

## Errors

| Condition | Result |
|-----------|--------|
| No video has this id, or it does not belong to the resolved product | not-found entry in `errors[]`, `null` in `data` |
| The parent product no longer exists | not-found entry in `errors[]` |
| The storage delete or the row delete throws | a failure entry in `errors[]`; over REST this is `500` |
| The role lacks `catalog.products.edit` | permission entry in `errors[]` |

## Permission

`catalog.products.edit`

## See also

- [Upload a Product Video (REST Only)](./videos-upload.md)
- [Delete a Product Image (GraphQL)](./images-delete.md)
- [Catalog Products overview](./)
