---
outline: false
examples:
  - id: create-downloadable-product-download-link
    title: Get the Download URL of a Purchased Product
    description: Check the customer may download a purchased link and return the URL that downloads it.
    query: |
      mutation createDownloadableProductDownloadLink($input: createDownloadableProductDownloadLinkInput!) {
        createDownloadableProductDownloadLink(input: $input) {
          downloadableProductDownloadLink {
            _id
            url
          }
        }
      }
    variables: |
      {
        "input": {
          "downloadableLinkPurchasedId": 4
        }
      }
    response: |
      {
        "data": {
          "createDownloadableProductDownloadLink": {
            "downloadableProductDownloadLink": {
              "_id": 4,
              "url": "https://api-demo.bagisto.com/api/shop/customer-downloadable-products/4/download"
            }
          }
        }
      }
    commonErrors:
      - error: "Unauthorized: Customer authentication required"
        cause: No customer Bearer token was sent
        solution: Log in and provide a valid customer authentication token
      - error: downloadableLinkPurchasedId is required
        cause: The input did not carry a purchase id
        solution: Send the numeric id of the purchased downloadable link
      - error: Downloadable link not found
        cause: No purchased downloadable link has this id
        solution: Read the id from the customer's own list of downloadable products
      - error: "Unauthorized: This download link does not belong to you"
        cause: The purchase belongs to another customer's order
        solution: Only ids from the authenticated customer's own purchases can be used
      - error: Download is pending. Please wait for the order to be invoiced.
        cause: The purchase is still pending because the order has not been invoiced
        solution: Wait until the order is invoiced, which switches the purchase to available
      - error: Download limit exceeded
        cause: The downloads already used have reached what the invoiced quantity allows
        solution: No further download is possible for this purchase
      - error: No more downloads available
        cause: The purchased downloads have all been used or canceled
        solution: No further download is possible for this purchase
---

# Get the Download URL of a Purchased Product

## About

The `createDownloadableProductDownloadLink` mutation checks that the authenticated customer may download a purchased link and returns the URL that downloads it. Every rule is enforced **here**, before the URL is handed out: ownership of the purchase, whether the order has been invoiced, and whether any downloads remain.

Generating the URL does **not** count as a download. The counter moves when the URL is followed, so a client may render a download button without spending one of the customer's downloads.

The mutation is the GraphQL counterpart of the REST endpoint that streams the file directly. Over GraphQL a response cannot carry a file, so the two steps are split: this mutation returns an address, and following it transfers the bytes.

## Authentication

This mutation requires an authenticated customer:

```
Authorization: Bearer <accessToken>
X-STOREFRONT-KEY: <storefrontKey>
```

Obtain the token via [Customer Login](/api/graphql-api/shop/mutations/customer-login); see the [Authentication](/api/graphql-api/authentication) page.

The returned URL is **not** public — it is `GET /api/shop/customer-downloadable-products/{id}/download`, which needs the same storefront key and customer token. Send both when following it, and do not hand the URL to a browser tab that cannot set headers.

## Input Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `downloadableLinkPurchasedId` | `Int!` | ✅ Yes | Numeric ID of the purchased downloadable link — the `_id` from [Get Downloadable Products](/api/graphql-api/shop/queries/get-customer-downloadable-products). |
| `clientMutationId` | `String` | ❌ No | Client-side identifier echoed back in the payload. |

## Possible Returns

The payload key is `downloadableProductDownloadLink`.

| Field | Type | Description |
|-------|------|-------------|
| `downloadableProductDownloadLink.id` | `ID!` | IRI identifier of the download link. |
| `downloadableProductDownloadLink._id` | `Int` | Numeric ID of the purchased downloadable link. |
| `downloadableProductDownloadLink.url` | `String` | The URL that downloads the file. |
| `clientMutationId` | `String` | The identifier sent in the input, echoed back. |

## What Is Checked Before a URL Is Returned

| Check | Failure |
|-------|---------|
| A customer token was sent | Unauthorized: Customer authentication required |
| The input carries a purchase id | downloadableLinkPurchasedId is required |
| A purchased link with that id exists | Downloadable link not found |
| The purchase sits on an order of this customer | Unauthorized: This download link does not belong to you |
| The purchase is not `pending` | Download is pending. Please wait for the order to be invoiced. |
| Downloads used are within what the invoiced quantity allows | Download limit exceeded |
| Purchased downloads remain after used and canceled ones | No more downloads available |

The ownership check reads the order behind the purchase, so one customer can never generate a link for another's file even with a valid id.

## Error Handling

### Purchase Still Pending

```json
{
  "errors": [
    {
      "message": "Download is pending. Please wait for the order to be invoiced.",
      "path": ["createDownloadableProductDownloadLink"]
    }
  ]
}
```

### Purchase of Another Customer

```json
{
  "errors": [
    {
      "message": "Unauthorized: This download link does not belong to you",
      "path": ["createDownloadableProductDownloadLink"]
    }
  ]
}
```

## Related Resources

- [Get Downloadable Products](/api/graphql-api/shop/queries/get-customer-downloadable-products) — the customer's purchases, and the source of the id this mutation takes
- [Get a Downloadable Product](/api/graphql-api/shop/queries/get-customer-downloadable-product) — one purchase, with its remaining downloads
- [Download a Purchased Product](/api/graphql-api/shop/queries/download-downloadable-product) — the REST endpoint the returned URL points at
