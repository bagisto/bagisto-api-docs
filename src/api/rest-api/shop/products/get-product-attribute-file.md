---
outline: false
examples:
  - id: download-attribute-file
    title: Download a Product File or Image Attribute
    description: Stream the file stored on a `file` attribute of a product. The response is the raw file, not JSON, so write it to disk rather than parsing it.
    request: |
      curl -X GET "http://localhost/api/shop/products/2/attribute-files/27" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -o size-chart.pdf
    response: |
      HTTP/1.1 200 OK
      Content-Type: application/pdf
      Content-Length: 184320
      Content-Disposition: attachment; filename=size-chart.pdf

      [binary file content]
    commonErrors:
      - error: 404 Not Found
        cause: "Product not found — the product is not visible in the current channel, the attribute does not exist, the attribute is neither a file nor an image attribute, the product has no value stored for it, or the stored file is missing from the disk"
        solution: Read GET /api/shop/products/2/attribute-values first and download only the attributes that have a stored value.
      - error: 401 Unauthorized
        cause: missing_key — no X-STOREFRONT-KEY header was sent
        solution: Send the storefront API key of the channel.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.

  - id: download-image-attribute
    title: Download an Image Attribute
    description: The same endpoint serves `image` attributes. The content type follows the stored file, so an image attribute answers with its own image type rather than `application/octet-stream`.
    request: |
      curl -X GET "http://localhost/api/shop/products/2/attribute-files/31" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -o care-label.png
    response: |
      HTTP/1.1 200 OK
      Content-Type: image/png
      Content-Length: 24576
      Content-Disposition: attachment; filename=care-label.png

      [binary file content]

---

# Download a Product File or Image Attribute

Streams the file stored on one EAV attribute of one product — a size chart, a specification sheet, a certificate, a care label. Only attributes of type `file` and type `image` are served; an attribute of any other type answers `404` even when it holds a value.

This is not the product gallery. Gallery images come back as URLs under `images[]` on [Get a Single Product by ID](/api/rest-api/shop/products/get-product) and from the images sub-resource; an `image` attribute is a separate EAV value a merchant filled in, and its bytes are only reachable here.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/products/{product_id}/attribute-files/{attribute_id}` | GET |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `product_id` | integer | Yes | Id of a product visible in the current storefront channel. |
| `attribute_id` | integer | Yes | Id of a `file` or `image` attribute. |

Both segments are constrained to digits by the route itself, so a slug or an attribute **code** in either position never reaches the endpoint — the request fails to match the route and answers `404` with Laravel's own not-found response rather than the API's problem document.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `X-Channel` | No | Channel to resolve the product in. The product must be reachable in this channel, otherwise the answer is `404`. |
| `Accept` | No | Ignored for the body, which is always the raw file |

**No customer token.** The operation takes the storefront key only, and the file is public to anyone who knows the two ids. Do not put a customer's private document on a product attribute.

`X-Locale` is declared on the operation but does not change which file is served: the value row is looked up by product and attribute alone.

## Response

`200 OK` with the raw file as the body. The response is streamed from the configured filesystem disk — there is no redirect to a storage URL, and no JSON wrapper.

| Header | Value |
|--------|-------|
| `Content-Type` | The stored file's own mime type, as the disk reports it — `application/pdf`, `image/png`, and so on. |
| `Content-Length` | Size of the stored file in bytes. |
| `Content-Disposition` | `attachment`, with the stored file's base name as the filename. |

The OpenAPI document declares the `200` as `application/octet-stream`. The code sends the file's real mime type instead, so read the response's own `Content-Type` rather than the declared one; `application/octet-stream` is only what an unrecognised file falls back to.

Because the disposition is `attachment`, a browser given this URL downloads the file rather than displaying it inline. To render an attribute image in a page, fetch it with `XMLHttpRequest` or `fetch` and build an object URL from the blob — the headers cannot be sent on a plain `<img src>`.

## Finding the Attribute Id

The ids come from the product's own attribute values:

1. `GET /api/shop/products/{product_id}/attribute-values` lists every EAV row stored for the product. A file or image attribute carries its stored path in `textValue`, and its `attribute` field is the IRI the attribute id sits at the end of.
2. `GET /api/shop/attributes` resolves an attribute **code** to its id and reports its `type`, which tells you whether this endpoint will serve it.

An attribute with no row, or a row whose `textValue` is empty, has nothing to download — this endpoint answers `404` for it.

## What Answers 404

Every one of these causes the same `404`, with the same message, so a client cannot tell them apart from the response alone:

- The product does not exist, or is not reachable in the current storefront channel.
- The attribute does not exist.
- The attribute's type is neither `file` nor `image`.
- The product has no value stored for that attribute.
- A path is stored but the file is no longer on the disk.

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Product not found"
}
```

The `detail` names the product even when the product was found and the attribute was the problem, so do not surface it to a shopper as written.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `401` | `missing_key` | No `X-STOREFRONT-KEY` header. |
| `403` | `invalid_key` | The storefront key is invalid or inactive, or not allowed from this IP address. |
| `404` | — | Product, file attribute, or stored file not found. |

Only the `404` is a problem document; the two key errors answer with the storefront-key error shape (`message` plus `error`).

## Best Practices

- **Check before you download.** Read the attribute values once per product and remember which attributes hold a file; calling this endpoint speculatively costs a round trip per attribute and answers `404` for most of them.
- **Trust the response headers, not the extension.** The filename in `Content-Disposition` is the stored name, which is generated at upload time and need not resemble what the merchant uploaded.
- **Send `X-Channel` consistently.** A product published in one channel only is downloadable in that channel only, so a multi-channel client that omits the header gets `404` for half its catalog.
- **Cache per product and attribute.** The bytes change only when the merchant replaces the file, and the response carries no entity tag to revalidate against.

## Related Resources

- [Download a Product File or Image Attribute](/api/graphql-api/shop/queries/get-product-attribute-file) — the GraphQL query, which returns the same file base64-encoded in `content` with its file name, mime type and size
- [List the Sub-Resources of a Product](/api/rest-api/shop/products/product-subresources) — the attribute-values sub-resource the ids come from
- [Get a Single Product by ID](/api/rest-api/shop/products/get-product) — the product detail, including the gallery images this endpoint does not serve
- [List Attributes and Get One by ID](/api/rest-api/shop/attributes/get-attributes) — attribute ids, codes and types
