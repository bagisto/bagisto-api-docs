---
outline: false
examples:
  - id: get-customer-profile
    title: Get the Customer Profile
    description: Retrieve the authenticated customer's profile information.
    request: |
      GET /api/shop/customer/profile
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    response: |
      HTTP/1.1 200 OK

      {
        "id": "1821",
        "firstName": "Doc",
        "lastName": "Check",
        "email": "doc.check@example.com",
        "phone": null,
        "gender": null,
        "dateOfBirth": null,
        "status": "1",
        "subscribedToNewsLetter": false,
        "isVerified": "0",
        "isSuspended": "0",
        "customerGroupId": 2,
        "customerGroupCode": "general",
        "customerGroupName": "General",
        "image": null,
        "success": null,
        "message": null
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: No customer token, or an invalid or expired one
        solution: Send a valid access token; when the body carries access_token_expired, refresh it first
      - error: 403 Forbidden
        cause: The storefront key is invalid or inactive, or the bearer may not act on this record
        solution: Check the X-STOREFRONT-KEY header and that the token belongs to a live customer
      - error: 404 Not Found
        cause: Customer profile not found
        solution: Verify authentication token validity

---

# Get the Customer Profile

Returns the profile of the customer the bearer token belongs to.

## Endpoint

```
GET /api/shop/customer/profile
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | Bearer token (customer login required) |

## Response

The response is a single object — the authenticated customer. There is no `customer` wrapper key and no enclosing array.

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Customer ID, returned as a string on this endpoint. |
| `firstName` / `lastName` | string | Name on the account. |
| `email` | string | Email address, also the login identifier. |
| `phone` | string | Phone number, `null` until one is saved. |
| `gender` | string | `Male`, `Female`, or `Other`. `null` until first set. |
| `dateOfBirth` | string | Birth date as `YYYY-MM-DD`. `null` until first set. |
| `status` | string | `"1"` while the account is active. |
| `subscribedToNewsLetter` | boolean | Newsletter subscription state. |
| `isVerified` | string | `"1"` once the email has been verified, `"0"` otherwise. |
| `isSuspended` | string | `"1"` when an admin has suspended the account. |
| `customerGroupId` | integer | Customer group the account belongs to. |
| `customerGroupCode` | string | Machine-readable code of that group, such as `general`. |
| `customerGroupName` | string | Display name of that group. |
| `image` | string | Profile image path, `null` when none is set. |
| `success` / `message` | string | Always `null` on a read; they carry values only on [Update the Customer Profile](/api/rest-api/shop/customers/update-customer-profile). |

Note the flags differ by endpoint: this read returns `isVerified` and `isSuspended` as `"0"` / `"1"`, while the update response returns them as `"false"` / `"true"`.

## Use Cases

- **Account dashboard** — one call returns everything the account screen shows, so no per-field lookups are needed.
- **Pre-fill the edit form** — read here, submit the changed subset to [Update the Customer Profile](/api/rest-api/shop/customers/update-customer-profile); the update is a partial patch.
- **Session-state check on load** — `401` means the stored access token is dead; a `200` doubles as confirmation the session is live.
- **Price the catalog for the right group** — `customerGroupCode` tells the client which customer-group prices apply to the signed-in shopper.

## Best Practices

- **Read the object directly** — the payload is `{…}`, so there is no array index to unwrap before reading a field.
- **Do not treat a `null` `gender` or `dateOfBirth` as an error** — the keys are present and `null` until the customer sets them.
- **Ignore `success` and `message` here** — they are structural placeholders on the read path.
- **Refresh before re-reading on `401`** — the access token lasts 15 minutes; exchange the refresh token at `POST /api/shop/customer/refresh` rather than sending the shopper back through login.

## Related Resources

- [Update the Customer Profile](/api/rest-api/shop/customers/update-customer-profile) — patch name, email, phone, and other profile fields
- [Get All Customer Addresses](/api/rest-api/shop/customers/get-customer-addresses) — the customer's saved address book
- [List the Customer's Orders](/api/rest-api/shop/customer-orders/get-customer-orders) — the customer's order history
