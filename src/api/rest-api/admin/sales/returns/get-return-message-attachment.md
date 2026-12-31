---
outline: false
apiType: rest
examples:
  - id: admin-return-message-attachment
    title: Download the Attachment of an RMA Message
    description: Streams the file attached to one RMA conversation message as a download, under its original name. A binary response, not JSON — the example shows the response headers rather than a body.
    request: |
      curl -X GET "https://your-domain.com/api/admin/rma/messages/87/attachment" \
        -H "Authorization: Bearer <token>" \
        -H "Accept: application/octet-stream" \
        -OJ
    response: |
      HTTP/1.1 200 OK
      Content-Type: image/jpeg
      Content-Length: 48213
      Content-Disposition: attachment; filename="zipper.jpg"

      <binary file data>
    commonErrors:
      - error: 401 Unauthorized
        cause: The bearer token is missing or invalid, its admin session was revoked, or the access token has expired
        solution: Refresh the admin access token, or sign in again.
      - error: 403 Forbidden
        cause: The role lacks sales.rma.requests
        solution: Grant the returns permission to the admin's role, or call with an admin that holds it.
      - error: 404 Not Found
        cause: No message has this id, the message carries no attachment, or the stored file is no longer on any disk
        solution: Re-read the message list; a message whose attachment is null has no file to download.
---

# Download the Attachment of an RMA Message

Streams the file attached to one message in a return's conversation thread, as a download under its original name — exactly as the admin panel serves it. The response is the **file itself**, not JSON.

A message on a return can carry a file, served from whichever disk holds it — the private one is tried first. The message listing hands out this endpoint rather than a storage URL, so the file is reached with the admin token rather than from a public path.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/rma/messages/{id}/attachment` | GET |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | RMA message id. Digits only — the route accepts no other shape. |

The id is the **message** id, not an attachment id and not a return id: read it from the `id` of a row returned by [List the Conversation Messages of an RMA Request](/api/rest-api/admin/sales/returns/list-return-messages). Each message of that listing carries `attachment` — the original file name, or `null` when the message has no file — and `attachmentUrl`, which is a ready-made absolute URL for this very endpoint (`null` when there is nothing to download). Following `attachmentUrl` is the intended route; it still needs the admin token.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Authorization` | Yes | `Bearer <token>` — an admin access token or an admin API token |
| `Accept` | Yes | `application/octet-stream` — the only output format this operation declares |

`Accept` matters more here than on a JSON endpoint. A request that sends **no** `Accept` header at all has one set to `application/json` for it before routing, which this operation does not produce; send `application/octet-stream` explicitly.

## Response

`200 OK` with the file's bytes. The headers, not a body, are what a client reads:

| Header | Value |
|--------|-------|
| `Content-Type` | The stored file's own media type — **not** `application/octet-stream`, which is only how the operation is declared. An attachment may be any type the store accepts, so do not assume an image. |
| `Content-Length` | The file size in bytes. |
| `Content-Disposition` | `attachment`, carrying the original file name the message stores — the same value the message listing returns as `attachment`. |

This is the one difference from [the RMA image endpoint](/api/rest-api/admin/sales/returns/get-return-image), which streams `inline` for display; here the disposition is `attachment`, so a browser saves the file rather than rendering it. In `curl`, `-OJ` honours the name from the header; `-o <name>` overrides it.

The body is streamed from whichever disk holds the file, the private one first. Nothing is redirected: there is no `3xx` and no signed storage URL in the answer, so the admin token has to travel on this request itself.

## Permission

`sales.rma.requests`

The same key the rest of the Returns reads take — no separate permission for files.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | The attachment is downloaded. |
| `401` | The bearer token is missing or invalid, its session was revoked or its admin is inactive (`unauthenticated`), the access token expired (`access_token_expired` — refresh and retry), or the API token expired or was revoked (`api_token_expired`, `api_token_revoked`). |
| `403` | The role lacks `sales.rma.requests`, or the API token is being used from a domain it is not allowed from (`api_token_domain_mismatch`). |
| `404` | Message, attachment or stored file not found. |

The `404` covers three causes, which the response does not distinguish: no message row has this id, the message carries no attachment, or the stored path is on neither the private disk nor the default one. The specification declares this `404` without a body schema, but the code raises the same not-found error as every other admin operation, so the answer is a JSON problem document:

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Message attachment not found."
}
```

A client reading this endpoint has to branch on the status before it trusts the body to be binary.

## Related Resources

- [Returns (RMA)](/api/rest-api/admin/sales/returns/) — the whole returns workflow
- [List the Conversation Messages of an RMA Request](/api/rest-api/admin/sales/returns/list-return-messages) — where the message id and `attachmentUrl` come from
- [Send a Message on an RMA Request](/api/rest-api/admin/sales/returns/send-return-message) — post an admin reply, with a file of its own
- [Show an Image Attached to an RMA Request](/api/rest-api/admin/sales/returns/get-return-image) — the other binary endpoint in this menu, served inline
- [Errors](/api/errors) — the problem-document shape the `404` uses
