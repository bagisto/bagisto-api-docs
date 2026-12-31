---
outline: false
examples:
  - id: show-return-image
    title: Show a Return Image
    description: Stream a photo attached to one of the authenticated customer's returns. The response is the image itself, not JSON.
    request: |
      curl -X GET "http://localhost/api/shop/return-images/5" \
        -H "Accept: application/octet-stream" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>" \
        --output damage-front.png
    response: |
      HTTP/1.1 200 OK
      Content-Type: image/png
      Content-Length: 48213
      Content-Disposition: inline; filename="damage-front.png"

      <binary image data>
    commonErrors:
      - error: 401 Unauthorized
        cause: missing_key — the X-STOREFRONT-KEY header was not sent
        solution: Send a valid storefront API key for this channel.
      - error: 403 Forbidden
        cause: invalid_key - the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid key for this channel and check the key's IP allow list.
      - error: 401 Unauthorized
        cause: No customer token was sent, or it is unknown, expired or revoked
        solution: Send both a valid storefront key and the customer Bearer token.
      - error: 404 Not Found
        cause: No image on this customer's own returns carries that id, or the stored file has gone missing
        solution: Use an images[].id from GET /api/shop/returns/{id} for a return the signed-in customer owns.

---

# Show a Return Image

Streams one photo the shopper attached when raising a return (RMA). It is what each `images[].url`
on [Get One of the Customer's Return Requests](/api/rest-api/shop/returns/view-return) points at, and
`{id}` is that row's `images[].id`.

**The response is the file, not JSON.** The bytes are streamed from the private disk the return
images are stored on, so there is no public storage URL to link a shopper's photo from and no
redirect to follow — point an `<img>` at this endpoint, or save the body, and send the credentials
with the request.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/return-images/{id}` | GET |

## Authentication

This endpoint requires an authenticated customer — send the storefront key and a customer Bearer
token. See the [Authentication](/api/rest-api/authentication) page. The image must belong to a
return of that customer's own orders; one on another customer's return answers `403`.

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | Id of the return image, from `images[].id` on `GET /api/shop/returns/{id}`. The route matches digits only. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | Bearer token (customer login required) |
| `Accept` | No | `application/octet-stream`. The answer is a file either way — this route sits outside the JSON pipeline and negotiates nothing. |

`X-Locale`, `X-Channel` and `X-Currency` are declared on the operation but change nothing here: the
route carries only the storefront-key middleware, and the answer is a stored file.

## Response Headers

`200 OK` carries the file inline, under the stored file's own name and content type.

| Header | Description |
|--------|-------------|
| `Content-Type` | The stored file's own media type — `image/png`, `image/jpeg`, and so on. The operation declares `application/octet-stream`, but what is actually sent is the image's type. |
| `Content-Length` | Size of the file in bytes. |
| `Content-Disposition` | `inline`, with the stored file's name — the image is meant to be displayed in the page rather than downloaded. This is the one difference from [Download a Return Message Attachment](/api/rest-api/shop/returns/get-return-message-attachment), which sends `attachment`. |

The admin API has a twin of this operation, `GET /api/admin/rma/requests/images/{id}`, which streams
the same file for staff: it is gated on an admin permission instead of ownership, so it can read the
image of any return rather than only the caller's own.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `401 Unauthorized` | `missing_key` — no `X-STOREFRONT-KEY` header. |
| `403 Forbidden` | `invalid_key` — the storefront key is invalid or inactive. |
| `401 Unauthorized` | No customer token was sent, or it is unknown, expired or revoked. |
| `404 Not Found` | No image with that id, or its stored file is missing. `detail` is `Return image not found.` |
| `403 Forbidden` | The image is on another customer's return. |

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Return image not found."
}
```

`404` covers three cases — an unknown id, a row whose `path` is empty, and a file that is no longer on
either disk. A client cannot tell them apart, and should treat all three as "this photo is not
available". An image on another customer's return answers `403`.

## Best Practices

- **Do not cache the URL as if it were public** — it needs the customer token, so a copy pasted into
  an email or a CDN will answer `403`.
- **Keep the ids with the return** — they come only from the return's own payload; there is no
  listing of images on their own.
- **Expect the file, not a document** — a client that calls `response.json()` on a `200` here will
  fail on the first byte.

## Related Resources

- [Get One of the Customer's Return Requests](/api/rest-api/shop/returns/view-return) — where `images[].id` and `images[].url` come from
- [Raise a Return Request](/api/rest-api/shop/returns/create-return) — the call that uploads these photos
- [Download a Return Message Attachment](/api/rest-api/shop/returns/get-return-message-attachment) — the same pattern for a file on a conversation message
- [Returns (RMA)](/api/rest-api/shop/returns/) — the menu overview, including the settings that gate it
