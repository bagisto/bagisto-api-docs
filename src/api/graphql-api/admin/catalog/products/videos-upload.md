---
outline: false
examples:
  - id: admin-catalog-product-video-upload
    title: Upload a Product Video (REST Only)
    description: GraphQL upload is NOT supported — binary file parts are not transportable over JSON GraphQL. Use the REST endpoint.
    query: |
      curl -X POST "https://your-domain.com/api/admin/catalog/products/12/videos" \
           -H "Authorization: Bearer <token>" \
           -F "video=@/path/to/clip.mp4" \
           -F "position=1"
    variables: |
      {}
    response: |
      <REST 201 — see REST docs>
---

# Upload a Product Video (REST Only)

Video upload is **REST-only**. A binary file part cannot be carried in a JSON GraphQL request, so `createAdminCatalogProductVideo` exists in the schema as a placeholder and **rejects every call** — it never accepts a file, whatever you send it.

Upload through [`POST /api/admin/catalog/products/{product_id}/videos`](/api/rest-api/admin/catalog/products/videos-upload) instead. Deleting a video, which carries no binary payload, does work over GraphQL.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `createAdminCatalogProductVideo(input:)` | Mutation | Placeholder — always fails |

## What happens if you call it

Every call is refused with `422` and the message:

> Video upload over GraphQL is not supported. Use `POST /api/admin/catalog/products/{product_id}/videos` with `multipart/form-data`.

The input type declares `productId`, `videoId` and `_id`, and the payload declares `adminCatalogProductVideo`, but none of it is reachable — the processor throws before it reads the input. Nothing is written and no row is created.

The same holds for images: see [Upload a Product Image (REST Only)](./images-upload.md).

## What the REST endpoint accepts

| Field | Required | Notes |
|-------|----------|-------|
| `video` | yes | The file part. `mp4`, `webm`, `ogg` or `mov`, checked against both the sent extension and the detected content type. |
| `position` | no | Sort position among the product's videos. |

The maximum accepted size is **100 MB**. A missing file, a disallowed type and an oversized file are each a `422`; an unknown `product_id` is a `404`.

## Permission

`catalog.products.edit` — the same permission the GraphQL placeholder checks before refusing, and the same one the delete mutation needs.

## See also

- [Delete a Product Video (GraphQL)](./videos-delete.md)
- [Upload a Product Image (REST Only)](./images-upload.md)
- [Upload a Product Video (REST)](/api/rest-api/admin/catalog/products/videos-upload)
