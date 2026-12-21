---
outline: false
apiType: rest
examples:
  - id: admin-catalog-downloadable-download
    title: Download a Stored Downloadable File
    description: Streams the stored file for a product attribute (a downloadable product's file/sample attribute) as a binary attachment.
    query: |
      curl -X GET "https://your-domain.com/api/admin/catalog/products/12/downloadable/26/download" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/octet-stream" \
        -o downloaded-file.zip
    response: |
      (binary file stream — application/octet-stream attachment)
---

# Download a Stored Downloadable File

Streams the stored file for a given product attribute (the file behind a downloadable product's file/sample attribute) as a binary attachment.

The response is a binary stream, not JSON — send `Accept: application/octet-stream`. There is no GraphQL counterpart, because a file stream cannot be expressed over GraphQL.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/catalog/products/{product_id}/downloadable/{attribute_id}/download` | GET |

## Path parameters

| Parameter | Type | Notes |
|-----------|------|-------|
| `product_id` | integer | Product ID. |
| `attribute_id` | integer | Attribute ID whose stored file path should be streamed. |

## Response

`200 OK` — the file as an `application/octet-stream` attachment.

## Errors

| HTTP | Cause |
|------|-------|
| `401 Unauthorized` | Missing or invalid admin Bearer token. |
| `403 Forbidden` | Admin role lacks `catalog.products.view`. |
| `404 Not Found` | No stored file for the given product / attribute. |
