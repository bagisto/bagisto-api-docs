---
outline: false
examples:
  - id: create-image-search-ai
    title: Search by Image with Magic AI Enabled
    description: Upload a base64 image and receive the keywords Magic AI read from it, ready to feed into a product search.
    query: |
      mutation createImageSearch($input: createImageSearchInput!) {
        createImageSearch(input: $input) {
          imageSearch {
            imageUrl
            keywords
            engine
          }
        }
      }
    variables: |
      {
        "input": {
          "image": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
          "fileName": "red-sneaker.png",
          "mimeType": "image/png"
        }
      }
    response: |
      {
        "data": {
          "createImageSearch": {
            "imageSearch": {
              "imageUrl": "https://api-demo.bagisto.com/storage/product-search/9tQpX3cVfLr2.png",
              "keywords": "red sneaker, running shoe, sportswear",
              "engine": "ai"
            }
          }
        }
      }
    commonErrors:
      - error: One or more of the uploaded files has an unsupported file type.
        cause: The image is missing, is not valid base64, is not a jpeg, jpg, png, gif, svg or webp, or is larger than 2 MB
        solution: Send a supported image under 2 MB, base64-encoded, and let the real file content decide the type
      - error: Too many attempts. Please try again in 60 seconds.
        cause: More than 10 image searches were made in a minute from this IP address
        solution: Throttle the client and retry after the number of seconds the message reports

  - id: create-image-search-tensorflow
    title: Search by Image with Magic AI Disabled
    description: With Magic AI off, the image is still stored and the response tells the client to run its own TensorFlow search.
    query: |
      mutation createImageSearch($input: createImageSearchInput!) {
        createImageSearch(input: $input) {
          imageSearch {
            imageUrl
            keywords
            engine
          }
          clientMutationId
        }
      }
    variables: |
      {
        "input": {
          "image": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
          "clientMutationId": "image-search-001"
        }
      }
    response: |
      {
        "data": {
          "createImageSearch": {
            "imageSearch": {
              "imageUrl": "https://api-demo.bagisto.com/storage/product-search/9tQpX3cVfLr2.png",
              "keywords": "",
              "engine": "tensorflow"
            },
            "clientMutationId": "image-search-001"
          }
        }
      }
---

# Search Products by Image

## About

The `createImageSearch` mutation stores an image the shopper supplied and reports how the storefront should search with it. It does **not** return products: the payload is a stored image URL, a set of keywords and the name of the engine that produced them.

Which engine answers depends on the store's configuration:

| `engine` | When | `keywords` | What the client does next |
|----------|------|------------|---------------------------|
| `ai` | Magic AI **and** its storefront image search are both enabled | The terms Magic AI read from the image | Run [Search Products](/api/graphql-api/shop/queries/search-products) with the keywords |
| `tensorflow` | Either setting is off, or the Magic AI call failed | Empty string | Run the client's own TensorFlow image model against `imageUrl` |

So a client reads `engine` first and branches on it. There is no error when Magic AI is switched off, and none when the AI call fails — the mutation falls back to `tensorflow` and reports it, which is what tells the client to search locally instead.

The image is stored under `product-search/` on the public disk either way, so `imageUrl` is usable in both modes — as the input to a local model, and as a thumbnail of what the shopper searched for.

## Authentication

This mutation needs only the storefront key — no customer login:

```
X-STOREFRONT-KEY: <storefrontKey>
```

See the [Authentication](/api/graphql-api/authentication) page.

**It is rate-limited to 10 requests a minute per IP address.** The eleventh call in a minute fails with a too-many-attempts message naming the number of seconds to wait; the image is not stored and no search is performed.

## Input Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `image` | `String!` | ✅ Yes | The image, base64-encoded. A raw base64 string or a full `data:` URI are both accepted; with a `data:` URI the mime type is taken from the prefix. |
| `fileName` | `String` | ❌ No | Name to store the image under. Defaults to `image`, with an extension derived from the mime type. |
| `mimeType` | `String` | ❌ No | Mime type of the image. It is a hint only — validation reads the real content of the file. |
| `clientMutationId` | `String` | ❌ No | Client-side identifier echoed back in the payload. |

The upload is validated the way the storefront's own image search validates it: the file must really be a `jpeg`, `jpg`, `png`, `gif`, `svg` or `webp`, and at most 2 MB. The declared `mimeType` and `fileName` never decide the outcome — a renamed executable is rejected on its content.

## Possible Returns

The payload key is `imageSearch`.

| Field | Type | Description |
|-------|------|-------------|
| `imageSearch.id` | `ID!` | IRI identifier of the image search. |
| `imageSearch.imageUrl` | `String` | Public URL of the stored image, under `product-search/`. |
| `imageSearch.keywords` | `String!` | Comma-separated keywords Magic AI read from the image, or an empty string when the TensorFlow engine is reported. |
| `imageSearch.engine` | `String!` | Which engine answered — `ai` or `tensorflow`. |
| `clientMutationId` | `String` | The identifier sent in the input, echoed back. |

## Error Handling

### Unsupported or Oversized Image

```json
{
  "errors": [
    {
      "message": "One or more of the uploaded files has an unsupported file type.",
      "path": ["createImageSearch"]
    }
  ]
}
```

Returned when `image` is empty, is not decodable base64, is not one of the supported image types, or exceeds 2 MB.

### Rate Limit Exceeded

```json
{
  "errors": [
    {
      "message": "Too many attempts. Please try again in 60 seconds.",
      "path": ["createImageSearch"]
    }
  ]
}
```

## Related Resources

- [Search Products](/api/graphql-api/shop/queries/search-products) — run the search with the keywords the AI engine returned
- [Get the Redirect of a Search Term](/api/graphql-api/shop/queries/get-search-redirect) — the text-search entry point, called before searching
- [Get Products](/api/graphql-api/shop/queries/get-products) — the catalog listing the results are rendered against
