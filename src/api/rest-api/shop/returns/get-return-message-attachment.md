---
outline: false
examples:
  - id: download-return-message-attachment
    title: Download a Return Message Attachment
    description: Stream the file attached to a message on one of the authenticated customer's returns. The response is the file itself, not JSON.
    request: |
      curl -X GET "http://localhost/api/shop/return-messages/87/attachment" \
        -H "Accept: application/octet-stream" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>" \
        --output zipper.jpg
    response: |
      HTTP/1.1 200 OK
      Content-Type: image/jpeg
      Content-Length: 92144
      Content-Disposition: attachment; filename="zipper.jpg"

      <binary file data>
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
        cause: No message on this customer's own returns carries that id, the message has no attachment, or the stored file has gone missing
        solution: Call GET /api/shop/return-messages?return_id=N first and use the id of a message whose attachmentUrl is not null.

---

# Download a Return Message Attachment

Streams the file attached to one message in a return's conversation thread. It is what each
`attachmentUrl` on
[List the Conversation Messages of a Return Request](/api/rest-api/shop/returns/list-return-messages)
points at, and `{id}` is that row's message `id` — not the return's id.

**The response is the file, not JSON.** Conversation attachments are stored on the private disk, so
there is no public storage URL: the bytes are streamed through this endpoint, under the name the
sender uploaded, and the request has to carry the customer's credentials. Files uploaded before the
private disk was introduced are still served — the stream falls back to the default disk when the
path is not on the private one.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/return-messages/{id}/attachment` | GET |

## Authentication

This endpoint requires an authenticated customer — send the storefront key and a customer Bearer
token. See the [Authentication](/api/rest-api/authentication) page. The message must sit on a return
raised against one of that customer's own orders; a message on another customer's return answers
`404` rather than `403`.

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | integer | Yes | Id of the **message**, from `GET /api/shop/return-messages`. The route matches digits only. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | Bearer token (customer login required) |
| `Accept` | No | `application/octet-stream`. The answer is a file either way — this route sits outside the JSON pipeline and negotiates nothing. |

`X-Locale`, `X-Channel` and `X-Currency` are declared on the operation but change nothing here: the
route carries only the storefront-key middleware, and the answer is a stored file.

## Response Headers

`200 OK` carries the file as a download, under the name it was uploaded with.

| Header | Description |
|--------|-------------|
| `Content-Type` | The stored file's own media type. The operation declares `application/octet-stream`, but what is actually sent is the file's type. |
| `Content-Length` | Size of the file in bytes. |
| `Content-Disposition` | `attachment`, with the original file name — the same value the message's `attachment` field carries. A browser saves it rather than rendering it, which is the difference from [Show a Return Image](/api/rest-api/shop/returns/get-return-image), where the disposition is `inline`. |

The admin API has a twin of this operation, `GET /api/admin/rma/messages/{id}/attachment`, which
streams the same file for staff: it is gated on an admin permission instead of ownership, so it can
read the attachment of any return's conversation rather than only the caller's own.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `401 Unauthorized` | `missing_key` — no `X-STOREFRONT-KEY` header. |
| `403 Forbidden` | `invalid_key` — the storefront key is invalid or inactive. |
| `401 Unauthorized` | No customer token was sent, or it is unknown, expired or revoked. |
| `404 Not Found` | No message with that id, the message carries no attachment, or its stored file is missing. `detail` is `Message attachment not found.` |
| `403 Forbidden` | The message is on another customer's return. |

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Message attachment not found."
}
```

A message with no file is **not** distinguished from an unknown one, so read `attachment` or
`attachmentUrl` from the message listing before offering a download link — a `null` there is the
reliable signal, and calling this endpoint to find out costs a `404`.

## Best Practices

- **Address the message, not the return** — the path takes the message id, and a return id in its
  place is a `404`, or answers `403` for someone else's message.
- **Do not expose the URL publicly** — it needs the customer token; a link mailed or cached outside
  the signed-in session answers `401`.
- **Use the sender's file name** — the `Content-Disposition` already carries it, so a client that
  streams the body to disk should read the header rather than inventing a name.

## Related Resources

- [List the Conversation Messages of a Return Request](/api/rest-api/shop/returns/list-return-messages) — where the message id and `attachmentUrl` come from
- [Send a Message on a Return Request](/api/rest-api/shop/returns/send-return-message) — the call that uploads a file to a thread
- [Show a Return Image](/api/rest-api/shop/returns/get-return-image) — the same pattern for a photo attached to the return itself
- [Returns (RMA)](/api/rest-api/shop/returns/) — the menu overview, including the settings that gate it
