---
outline: false
apiType: rest
examples:
  - id: admin-return-image
    title: Show an Image Attached to an RMA Request
    description: Streams the image bytes inline, under the stored file's own content type. A binary response, not JSON — the example shows the response headers rather than a body.
    request: |
      curl -X GET "https://your-domain.com/api/admin/rma/requests/images/5" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/octet-stream" \
        -o proof.jpg
    response: |
      HTTP/1.1 200 OK
      Content-Type: image/jpeg
      Content-Length: 48213
      Content-Disposition: inline; filename="zipper.jpg"

      <binary image data>
    commonErrors:
      - error: 401 Unauthorized
        cause: The bearer token is missing or invalid, its admin session was revoked, or the access token has expired
        solution: Refresh the admin access token, or sign in again.
      - error: 403 Forbidden
        cause: The role lacks sales.rma.requests
        solution: Grant the returns permission to the admin's role, or call with an admin that holds it.
      - error: 404 Not Found
        cause: No image has this id, the image row carries no stored path, or the file is no longer on any disk
        solution: Re-read the RMA request detail and use a current images[].id; a missing file cannot be recovered through the API.
---

# Show an Image Attached to an RMA Request

Streams one proof image attached to a return request, for display in a page — exactly as the admin panel renders it. The response is the **image itself**, not JSON: the bytes are streamed under the stored file's own content type, with an `inline` content disposition.

This is the way to read an RMA image over the API. The file is served from whichever disk holds it — the private one is tried first — and the return detail hands out this endpoint rather than a storage URL, so the image is reached with the admin token rather than from a public path.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/rma/requests/images/{id}` | GET |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | RMA image id. Digits only — the route accepts no other shape. |

The id is an **image** id, not a return id. Read it from the `images[].id` of [Get a Return](/api/rest-api/admin/sales/returns/get-return); each entry of that array also carries a ready-made `url` pointing at this endpoint, so a client can usually follow the URL rather than assemble the path itself.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <token>` — an admin access token or an admin API token |
| `Accept` | Yes | `application/octet-stream` — the only output format this operation declares |

`Accept` matters more here than on a JSON endpoint. A request that sends **no** `Accept` header at all has one set to `application/json` for it before routing, which this operation does not produce; send `application/octet-stream` explicitly.

## Response

`200 OK` with the image bytes. The headers, not a body, are what a client reads:

| Header | Value |
|--------|-------|
| `Content-Type` | The stored file's own media type, for example `image/jpeg` or `image/png` — **not** `application/octet-stream`, which is only how the operation is declared. |
| `Content-Length` | The file size in bytes. |
| `Content-Disposition` | `inline`, with the stored file's name — so a browser renders it in place rather than offering a download. |

The body is streamed from whichever disk holds the file, the private one first. Nothing is redirected: there is no `3xx` and no signed storage URL in the answer, so the caller must send the admin token on this request itself. An `<img>` tag cannot carry that header, which is why a client that displays these images fetches them and renders a blob or data URL instead of pointing an `src` at the endpoint.

## Permission

`sales.rma.requests`

The same key the rest of the Returns reads take — no separate permission for files.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | The image is streamed inline. |
| `401` | The bearer token is missing or invalid, its session was revoked or its admin is inactive (`unauthenticated`), the access token expired (`access_token_expired` — refresh and retry), or the API token expired or was revoked (`api_token_expired`, `api_token_revoked`). |
| `403` | The role lacks `sales.rma.requests`, or the API token is being used from a domain it is not allowed from (`api_token_domain_mismatch`). |
| `404` | Image or stored file not found. |

The `404` covers three different causes, which the response does not distinguish: no image row has this id, the row has no stored path, or the path it names is on neither the private disk nor the default one. Unlike the `200`, the `404` is a JSON problem document:

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Return image not found."
}
```

So a client reading this endpoint has to branch on the status before it trusts the body to be binary.

## Related Resources

- [Returns (RMA)](/api/rest-api/admin/sales/returns/) — the whole returns workflow
- [Get a Return](/api/rest-api/admin/sales/returns/get-return) — where the `images[].id` and its `url` come from
- [Create a Return](/api/rest-api/admin/sales/returns/create-return) — attaches these images as multipart `images[]`
- [Download the Attachment of an RMA Message](/api/rest-api/admin/sales/returns/get-return-message-attachment) — the other binary endpoint in this menu
- [Errors](/api/errors) — the problem-document shape the `404` uses
