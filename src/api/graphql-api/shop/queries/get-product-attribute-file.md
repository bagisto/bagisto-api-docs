---
outline: false
examples:
  - id: get-product-attribute-file
    title: Download a Product File Attribute
    description: Retrieve a stored file attribute of a product, base64-encoded, with its name, mime type and size.
    query: |
      query productAttributeFile($productId: Int!, $attributeId: Int!) {
        productAttributeFile(productId: $productId, attributeId: $attributeId) {
          productId
          attributeId
          fileName
          mimeType
          size
          content
        }
      }
    variables: |
      {
        "productId": 2506,
        "attributeId": 31
      }
    response: |
      {
        "data": {
          "productAttributeFile": {
            "productId": 2506,
            "attributeId": 31,
            "fileName": "manual.pdf",
            "mimeType": "application/pdf",
            "size": 20,
            "content": "c2FtcGxlIGZpbGUgY29udGVudHM="
          }
        }
      }
    commonErrors:
      - error: Product not found
        cause: The product is not visible in the current storefront channel, the attribute is not a file or image attribute, the product has no value stored for it, or the stored file is missing
        solution: Check the product is enabled and in the channel, and that the attribute id belongs to a file or image attribute the product actually has a value for

  - id: get-product-attribute-file-metadata
    title: Read Only the File Metadata
    description: Leave the content field out of the selection to learn the file's name, type and size without transferring it.
    query: |
      query productAttributeFile($productId: Int!, $attributeId: Int!) {
        productAttributeFile(productId: $productId, attributeId: $attributeId) {
          fileName
          mimeType
          size
        }
      }
    variables: |
      {
        "productId": 2506,
        "attributeId": 31
      }
    response: |
      {
        "data": {
          "productAttributeFile": {
            "fileName": "manual.pdf",
            "mimeType": "application/pdf",
            "size": 20
          }
        }
      }
---

# Download a Product File or Image Attribute

## About

The `productAttributeFile` query returns a stored **file** or **image** attribute of a product, base64-encoded in `content` along with its file name, mime type and size. These are EAV attributes of type `file` or `image` — a spec sheet, a manual, a certificate, a size chart — not the product's gallery images, which have their own [Product Images](/api/graphql-api/shop/queries/get-product-images) query.

The product must be reachable in the current storefront channel: a disabled product, or one outside the channel, is reported as not found rather than refused, so the query cannot be used to probe the catalog.

Because the file travels inside the GraphQL response, select `content` only when the client is going to use the bytes. Leaving it out returns the metadata alone, which is enough to render a download link or decide whether to fetch the file at all.

## Authentication

This query needs only the storefront key — no customer token:

```
X-STOREFRONT-KEY: <storefrontKey>
```

See the [Authentication](/api/graphql-api/authentication) page.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `productId` | `Int!` | ✅ Yes | Numeric ID of the product that owns the attribute value. |
| `attributeId` | `Int!` | ✅ Yes | Numeric ID of the attribute. Must be an attribute of type `file` or `image`. |

Both are plain integers, not IRIs. The numeric product ID is the `_id` field on [Get Product](/api/graphql-api/shop/queries/get-product); the numeric attribute ID is the `_id` on [Get Attributes](/api/graphql-api/shop/queries/get-attributes).

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier of the file result. |
| `productId` | `Int` | Numeric ID of the product, echoed back. |
| `attributeId` | `Int` | Numeric ID of the attribute, echoed back. |
| `fileName` | `String` | File name of the stored file. |
| `mimeType` | `String` | Mime type read from the stored file, falling back to `application/octet-stream`. |
| `size` | `Int` | Size of the decoded file in bytes. |
| `content` | `String` | The file itself, base64-encoded. Decode it before writing it to disk. |

`size` counts the **decoded** bytes, so it will not match the length of the `content` string — base64 is roughly a third larger.

## Error Handling

### Product, Attribute or File Not Found

One message covers every failure, so that a caller cannot tell a hidden product from a missing file:

```json
{
  "errors": [
    {
      "message": "Product not found",
      "path": ["productAttributeFile"]
    }
  ]
}
```

It is returned when the product is not visible in the current storefront channel, the attribute does not exist or is not of type `file` or `image`, the product holds no value for it, or the stored file is gone from disk.

## Related Resources

- [Get Product](/api/graphql-api/shop/queries/get-product) — the product whose attribute value this is
- [Get Attributes](/api/graphql-api/shop/queries/get-attributes) — find the attribute id of a file or image attribute
- [List Product Images](/api/graphql-api/shop/queries/get-product-images) — the product's gallery images, which are not file attributes
