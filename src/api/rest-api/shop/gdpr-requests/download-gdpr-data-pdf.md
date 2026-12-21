---
outline: false
examples:
  - id: download-gdpr-data-pdf
    title: Download GDPR Data PDF
    description: Stream the signed-in customer's GDPR export as a PDF attachment and save it to disk.
    request: |
      curl -X GET "http://localhost/api/shop/gdpr-data/pdf" \
        -H "Accept: application/pdf" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>" \
        -o customerInfo.pdf
    response: |
      HTTP/1.1 200 OK
      Content-Type: application/pdf
      Content-Disposition: attachment; filename="customerInfo.pdf"

      (binary PDF stream)
    commonErrors:
      - error: 401 Unauthorized
        cause: No customer bearer token was sent, or the X-STOREFRONT-KEY header is missing (missing_key)
        solution: Send a valid storefront key, then log in and send the returned accessToken as Authorization Bearer.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.
      - error: 404 Not Found
        cause: GDPR is switched off in the store's admin configuration
        solution: Ask an admin to enable GDPR, or check GET /api/shop/gdpr-status before offering the download.

---

# Download GDPR Data PDF

Stream the signed-in customer's data as a PDF document — the file a shopper keeps or prints after asking for a copy of their record. The body is the PDF itself, not a JSON envelope carrying a link: there is no `downloadUrl` to follow and no temporary file on the server. The response always comes back as an attachment named `customerInfo.pdf`.

Like [Export the Authenticated Customer Data](/api/rest-api/shop/gdpr-requests/export-gdpr-data), this is **unconditional** — no GDPR data request has to exist, and nothing has to be approved. It needs a customer token and GDPR switched on in the store's admin configuration, and nothing else.

## How this differs from a GDPR data request

The `/api/shop/gdpr-requests` endpoints raise and track a *ticket* asking the store to delete or update the customer's data, and an admin fulfils it. This endpoint hands over the data as it stands and changes nothing. A shopper can download the PDF without ever raising a request, and raising one does not produce a PDF.

The two also report a disabled feature differently: this endpoint answers `404 Not Found`, while [Raise a GDPR Data Request](/api/rest-api/shop/gdpr-requests/create-gdpr-request) answers `400 Bad Request`. The `detail` is the same sentence in both.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/gdpr-data/pdf` | GET |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <accessToken>` of the signed-in customer |
| `Accept` | No | `application/pdf`. The route answers with a PDF whatever is sent. |

`X-Locale`, `X-Channel` and `X-Currency` are declared on the operation, but this route is registered on its own rather than through the API resource layer and carries only the storefront-key middleware, so the locale and channel middleware never runs for it. The document is rendered in the application's current locale; sending `X-Locale` does not translate it.

## Response

`200 OK`, with the PDF as the body.

| Header | Value |
|--------|-------|
| `Content-Type` | `application/pdf` |
| `Content-Disposition` | `attachment; filename="customerInfo.pdf"` — a fixed name, not one built from the customer or the date |

The page is A4 portrait, rendered from core's own GDPR view.

### What the PDF contains

Three sections, in this order.

| Section | Fields |
|---------|--------|
| Account information | First name, last name, email, gender, date of birth, phone |
| Address information | One block per saved address: city, company, country, first name, last name, postcode, address line 1, address line 2, phone, VAT ID |
| Order information | One row per order: order ID, status, product name, SKU, quantity, type, shipping, amount |

Four of those cells are rendered as `N/A` on every store, because the view reads keys the tables no longer carry: the two address lines, which were merged into a single `address` column, and the product name, SKU, quantity and type on the order rows, which are order-*item* columns rather than order columns. The JSON export carries all of them properly, so use [Export the Authenticated Customer Data](/api/rest-api/shop/gdpr-requests/export-gdpr-data) when the values themselves matter and this endpoint when the shopper wants a file.

### Compared with the JSON export

The two endpoints read the customer's record twice over, with different selections, so the PDF is not a rendering of the JSON body.

| | PDF | JSON export |
|---|---|---|
| Profile | Six fields, no customer ID | Seven fields, including `id` |
| Addresses | City, company, country, names, postcode, phone, VAT ID | The above plus `address`, `state`, `email` and `default_address` |
| Orders | One flat row per order | The full order summary, with every ordered line nested under `items` |
| Money | Grand total only | Grand total, subtotal, tax, shipping and discount |

## Scope

The document covers the bearer's own customer and nothing else — the profile is the authenticated customer, the addresses are their own saved address book, and the orders are selected on their customer ID. No parameter widens it.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | The PDF. |
| `401` | No customer bearer token was sent (a problem document, `detail` *"Authentication token is required"*), or the `X-STOREFRONT-KEY` header is missing (`missing_key`). |
| `403` | The storefront key is invalid or inactive, or not allowed from this IP address (`invalid_key`). |
| `404` | GDPR is disabled in the store's admin configuration. |

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "GDPR data requests are disabled. Please enable GDPR from the admin configuration."
}
```

An error answers with JSON even though the success path is binary, so branch on the status code before writing the body to a file.

The operation declares no `429`, but one can still arrive: the per-customer request throttle applies to every storefront call carrying a customer access token, and the storefront key has a limit of its own. Both are described on [Rate Limiting](/api/rate-limiting).

## Use Cases

- **A "download my data" button** — fetch in code with both auth headers and hand the blob to the shopper. The JSON export fills the on-screen view; this fills the file.
- **Attaching a record to a support ticket** — the PDF is self-contained, so it can be forwarded as-is once the shopper has downloaded it.

## Best Practices

- **Do not put this URL in an anchor tag.** A browser navigation sends neither `Authorization` nor `X-STOREFRONT-KEY`, and the download fails. Fetch it and create an object URL from the response.
- **Check the content type before saving.** A failure returns `application/json`; saving that produces a file that will not open.
- **Do not rely on the filename being unique.** Every customer's download is called `customerInfo.pdf`, so rename it on the client if several can be saved side by side.
- **Offer the JSON export alongside it.** The PDF is for a person to read; a client that needs the values should parse [Export the Authenticated Customer Data](/api/rest-api/shop/gdpr-requests/export-gdpr-data) instead of the document.

## Related Resources

- [Export the Authenticated Customer Data](/api/rest-api/shop/gdpr-requests/export-gdpr-data) — the same data as JSON, with more of it
- [Check Whether GDPR Requests Are Enabled](/api/rest-api/shop/gdpr-requests/gdpr-status) — the setting that gates both
- [Raise a GDPR Data Request](/api/rest-api/shop/gdpr-requests/create-gdpr-request) — ask the store to delete or update the data
- [Download Invoice PDF](/api/rest-api/shop/customer-invoices/download-customer-invoice-pdf) — the other binary download on the storefront API
- [GDPR Data Requests](/api/rest-api/shop/gdpr-requests/) — the menu overview
