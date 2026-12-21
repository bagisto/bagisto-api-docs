---
outline: false
examples:
  - id: image-search-ai
    title: Search Products by Image
    description: Upload an image as `multipart/form-data`. With Magic AI's storefront image search enabled, the keywords come back from the AI provider and `engine` is `ai`.
    request: |
      curl -X POST "http://localhost/api/shop/image-searches" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -F "image=@red-sneaker.jpg"
    response: |
      HTTP/1.1 200 OK

      {
        "imageUrl": "http://localhost/storage/product-search/9tQpX3cVfLr2.jpg",
        "keywords": "red sneaker, running shoe, sportswear",
        "engine": "ai"
      }
    commonErrors:
      - error: 422 Unprocessable Content
        cause: "One or more of the uploaded files has an unsupported file type. — no image field, a file that is not a jpeg, jpg, png, gif, svg or webp image, or one larger than 2 MB"
        solution: Post a single supported image under the field name image, at most 2 MB.
      - error: 429 Too Many Requests
        cause: More than 10 image searches in a minute from this IP address
        solution: Wait the number of seconds named in the message, then retry.
      - error: 401 Unauthorized
        cause: missing_key — no X-STOREFRONT-KEY header was sent
        solution: Send the storefront API key of the channel.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.

  - id: image-search-tensorflow
    title: Image Search Without Magic AI
    description: With Magic AI off, the image is still stored and returned, `keywords` is empty, and `engine` is `tensorflow` — the client is expected to classify the image itself.
    request: |
      curl -X POST "http://localhost/api/shop/image-searches" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -F "image=@red-sneaker.jpg"
    response: |
      HTTP/1.1 200 OK

      {
        "imageUrl": "http://localhost/storage/product-search/9tQpX3cVfLr2.jpg",
        "keywords": "",
        "engine": "tensorflow"
      }

---

# Search Products by Image

Uploads a photo and turns it into something the catalog can be searched with. The endpoint stores the image, returns its public URL, and — when Magic AI's storefront image search is enabled — a comma-separated list of keywords read from the picture.

**It does not return products.** There is no matching, no score and no product list in the response; nothing is compared against the catalog here. The search itself is the client's next call: take a keyword and run [Search Products](/api/rest-api/shop/products/search-product) with it. That division is deliberate, because the two engines produce their keywords in different places — `ai` server-side, `tensorflow` in the client.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/image-searches` | POST |

Answers `200`, not `201`: nothing addressable is created, so there is no resource to point a `Location` header at.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `multipart/form-data`, with the boundary. Let the HTTP client set it — a hand-written value without a boundary cannot be parsed. |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Accept` | No | `application/json` |

No customer token: the endpoint needs the storefront key and nothing else, so a guest can search by image.

## Request Body

`multipart/form-data` with a single file field.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `image` | file | Yes | A `jpeg`, `jpg`, `png`, `gif`, `svg` or `webp` image of at most 2 MB. |

The REST operation takes a **file upload only**. The processor reads the uploaded file from the request, and a JSON body carrying base64 or a URL is not read on this endpoint — base64 is the GraphQL mutation's input, where `image` holds the encoded bytes, optionally as a `data:` URI. A JSON POST here fails validation and answers `422`.

Three limits apply to the file, all enforced on the file itself rather than on what the client claims:

| Limit | Value |
|-------|-------|
| Size | 2 MB (`max:2048` kilobytes) |
| Extensions | `jpeg`, `jpg`, `png`, `gif`, `svg`, `webp` |
| Content | Validated as a real image, so a renamed executable is rejected however its field is labelled |

An accepted SVG is sanitised after it is stored, which strips the scriptable parts a shopper could otherwise smuggle in.

## Response Fields

`200 OK` with a flat object.

| Field | Type | Description |
|-------|------|-------------|
| `imageUrl` | string | Public URL of the stored upload, under the `product-search` directory with a generated name. |
| `keywords` | string | Comma-separated search keywords from Magic AI, or an empty string when the AI engine was not used. |
| `engine` | string | `ai` or `tensorflow` — which side produced, or must produce, the keywords. |

## The Two Engines

`engine` tells the client whose job the classification is. It is `ai` only when **both** Magic AI settings are on:

| Setting | What it governs |
|---------|-----------------|
| `magic_ai.general.settings.enabled` | Magic AI as a whole |
| `magic_ai.storefront_features.image_search.enabled` | The storefront image-search feature in particular |
| `magic_ai.storefront_features.image_search.model` | The model used for this feature, falling back to the configured provider's default text model |

With both on, the image is sent to the configured AI provider, which is asked for short, specific search keywords — product type, material, colour, style, visible brand — and `keywords` carries its comma-separated answer with `engine: ai`.

With either off, nothing is sent anywhere: `keywords` is empty and `engine` is `tensorflow`, which is the API's way of saying *classify this yourself*. Core's storefront then loads TensorFlow.js and the MobileNet model in the browser, classifies the image at `imageUrl`, and searches with the first class name it gets back. A non-browser client has to do the equivalent or fall back to a text search box.

An AI call that fails is not an error for the request: the exception is logged and the response degrades to `keywords: ""` with `engine: tensorflow`, so a client must handle the TensorFlow branch even on a store where Magic AI is configured.

## Using the Keywords

Core's storefront treats the keyword list as an ordered set of candidates:

1. Split `keywords` on commas and trim each term.
2. If nothing survives, tell the shopper the image could not be read — there is nothing to search with.
3. Search with the **first** term: `GET /api/shop/products?query=<term>`.
4. Keep the remaining terms for a "related searches" row, or to retry with when the first term returns nothing.

The keywords are plain search terms, so every filter, sort and pagination parameter on the listing applies to an image search exactly as it does to a typed one.

## Rate Limit

Ten requests a minute per IP address, counted by the API itself rather than by the global throttle. The eleventh answers `429` with the seconds to wait inside the message:

```json
{
  "type": "/errors/429",
  "title": "Bad Request",
  "status": 429,
  "detail": "Too many attempts. Please try again in 47 seconds."
}
```

The response carries **no `Retry-After` header** on this endpoint, so a client that backs off automatically has to read the number out of `detail` or use a fixed delay. As with the other problem documents the package returns, `title` reads `Bad Request` whatever the status — key on `status`.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `400` | Invalid input — the generic rejection declared on the operation. |
| `401` | `missing_key` — no `X-STOREFRONT-KEY` header. |
| `403` | `invalid_key` — the storefront key is invalid or inactive, or not allowed from this IP address. |
| `422` | Image is missing, unsupported, or larger than 2 MB. |
| `429` | More than 10 image searches in a minute from this IP address. |

In practice the processor's own two rejections are the `422` and the `429`; both are problem documents whose `detail` holds the translated message.

## Best Practices

- **Expect `tensorflow` as the default.** A store that has never configured Magic AI answers `tensorflow` with empty keywords, which is a working response, not a failure. A client with no classifier of its own should fall back to the text search box rather than showing an error.
- **Resize before uploading.** A phone photo is routinely larger than 2 MB and will be rejected; scaling the longest edge down client-side keeps the upload inside the limit and the request fast.
- **Treat `imageUrl` as public.** It is a storage URL with no token on it, and anyone who has it can fetch the image. Do not route private documents or photos of people through an image search.
- **Do not retry a `422`.** The same file fails the same way; surface the supported formats and the size limit to the shopper instead.
- **Check the store's own flags before showing the entry point.** `GET /api/shop/store-config` reports `imageSearchEnabled` and `aiImageSearchEnabled`, which are what core's storefront gates its camera button on. This endpoint itself does not read the storefront toggle, so it answers even on a store where the merchant has hidden the feature — the gate is the client's to apply.

## Related Resources

- [Search Products](/api/rest-api/shop/products/search-product) — the catalog search the keywords are fed into
- [Get the Redirect of a Search Term](/api/rest-api/shop/products/search-redirect) — the redirect and "did you mean" lookup for a typed term
- [List Products with Search, Filters, Sorting and Pagination](/api/rest-api/shop/products/get-products) — the listing surface and its filters
- [Search Products by Image](/api/graphql-api/shop/mutations/create-image-search) — the GraphQL mutation, which takes the image base64-encoded
