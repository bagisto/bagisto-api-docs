---
outline: false
examples:
  - id: download-customer-data-pdf
    title: Download GDPR Data PDF
    description: Retrieve the authenticated customer's GDPR export as a base64-encoded PDF.
    query: |
      query GdprDataPdf {
        gdprDataPdf {
          fileName
          mimeType
          size
          content
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "gdprDataPdf": {
            "fileName": "customerInfo.pdf",
            "mimeType": "application/pdf",
            "size": 18432,
            "content": "JVBERi0xLjQKJeLjz9MKMyAwIG9iago8PC9UeXBlL1BhZ2U..."
          }
        }
      }
    commonErrors:
      - error: GDPR disabled
        cause: GDPR data requests are turned off in the store's admin configuration
        solution: Re-enable GDPR from the admin configuration before calling this query
      - error: UNAUTHENTICATED
        cause: Missing or invalid customer Bearer token
        solution: Log in and provide a valid customer authentication token

  - id: download-customer-data-pdf-metadata
    title: Check the PDF Size Before Fetching It
    description: Leave the content field out of the selection to learn how large the export is before transferring it.
    query: |
      query GdprDataPdf {
        gdprDataPdf {
          fileName
          mimeType
          size
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "gdprDataPdf": {
            "fileName": "customerInfo.pdf",
            "mimeType": "application/pdf",
            "size": 18432
          }
        }
      }
---

# Download GDPR Data PDF

## About

The `gdprDataPdf` query returns the **authenticated customer's** GDPR data export as a PDF, base64-encoded in `content`. The document is rendered server-side from the store's own GDPR template and always comes back named `customerInfo.pdf` — it is the printable copy a customer keeps or forwards, where [Export the Authenticated Customer Data](/api/graphql-api/shop/gdpr-requests/queries/export-customer-data) is the machine-readable form of the same request.

The PDF covers the customer's profile, their saved addresses and their orders. Its order rows are **narrower** than the JSON export's: the rendered document lists the order status, the product name and SKU, the quantity ordered, the type, the shipping title and the grand total, while the JSON export carries the full column set and the per-item breakdown. Use the JSON export when a client needs to process the data, and this one when it needs to hand the customer a file.

There are no arguments and no customer id — the export is always of the customer the token belongs to.

## Authentication

This query requires an authenticated customer — send the storefront key and a customer Bearer token:

```
Authorization: Bearer <accessToken>
X-STOREFRONT-KEY: <storefrontKey>
```

Obtain the token via [Customer Login](/api/graphql-api/shop/mutations/customer-login); see the [Authentication](/api/graphql-api/authentication) page.

## GDPR must be enabled

If GDPR data requests are disabled in the store's admin configuration, the query fails with the message **"GDPR data requests are disabled. Please enable GDPR from the admin configuration."** in `errors[]`. The feature has been turned off on the admin side.

## Arguments

This query takes no arguments.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier of the export. |
| `fileName` | `String` | Always `customerInfo.pdf`. |
| `mimeType` | `String` | Always `application/pdf`. |
| `size` | `Int` | Size of the decoded PDF in bytes. |
| `content` | `String` | The PDF itself, base64-encoded. Decoded, it starts with `%PDF`. |

`size` counts the **decoded** bytes, so it will not match the length of the `content` string. Selecting `fileName`, `mimeType` and `size` without `content` renders the PDF but leaves it out of the response, which lets a client show the file size before it transfers the document.

## Related Resources

- [Export the Authenticated Customer Data](/api/graphql-api/shop/gdpr-requests/queries/export-customer-data) — the same export as JSON, with the full order columns
- [GDPR Requests Overview](/api/graphql-api/shop/gdpr-requests/) — the feature flag and the request lifecycle
- [GDPR Workflow](/api/workflows/shop/gdpr) — where the export sits in a privacy-centre page
