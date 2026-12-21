---
outline: false
examples:
  - id: delete-customer-profile
    title: Delete the Customer Account
    description: Permanently delete the authenticated customer's account. The account is identified by the Bearer token; the body carries the current password as confirmation.
    request: |
      DELETE /api/shop/customer/profile
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer 12|Iy8NExampleCustomerAccessToken

      {
        "password": "current-password"
      }
    response: |
      HTTP/1.1 200 OK

      {
        "success": true,
        "message": "Your account has been deleted successfully."
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: The Bearer token is missing, invalid, or already revoked by an earlier delete
        solution: Log the customer in and send the access token returned by the login response
      - error: 422 Unprocessable Entity
        cause: The password is missing or incorrect, or the customer has pending or processing orders
        solution: Send the account's current password; wait until the open orders are completed or cancelled
      - error: 401 on every later request
        cause: This is expected — deleting the account ends all of its sessions
        solution: Clear the stored tokens client-side and return the shopper to a logged-out state

---

# Delete the Customer Account

Permanently delete the authenticated customer's account.

## Endpoint

```
DELETE /api/shop/customer/profile
```

The call takes no path parameter. The account acted on is always the one the Bearer token belongs to, so there is no way to aim it at someone else's record.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | Bearer token of the customer being deleted |

## Request Body

```json
{
  "password": "current-password"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `password` | string | Yes | The account's current password. It confirms the deletion; a missing or wrong value answers `422`. |

Deletion is refused with `422` while the customer has pending or processing orders.

## Response

`200 OK` with `success` and `message`.

| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | `true` when the account was deleted. |
| `message` | string | `Your account has been deleted successfully.` |

## What Deletion Removes

| Data | Outcome |
|------|---------|
| Customer record and profile image | Deleted. |
| Sessions and tokens | All ended — every later request with the access or refresh token answers `401`. |
| Saved addresses | Deleted. |
| Cart, wishlist, and compare list | Deleted. |
| Customer notes, social accounts, GDPR requests | Deleted. |
| Purchased downloadable links | Deleted, so the shopper loses access to files they had bought. |
| Orders | Kept, with the customer link cleared. The name and email captured on the order at checkout remain on the order record. |
| Invoices, shipments, refunds | Kept, attached to those orders. |
| Newsletter subscription | Kept, with the customer link cleared — the address stays subscribed. |
| Product reviews | Kept and still displayed. |
| EU withdrawal requests | Kept, with the customer link cleared. |

The email address becomes free again the moment the record is gone, so the shopper can register a fresh account with it.

## Use Cases

- **Account-closure screen** — call once from a confirmed "delete my account" action, then discard the stored token and route the shopper to the logged-out home page.
- **GDPR erasure by the shopper** — this is the self-service counterpart to [Raise a GDPR Data Request](/api/rest-api/shop/gdpr-requests/create-gdpr-request) with a `delete` type, which instead queues the erasure for an admin to action.

## Best Practices

- **Collect the password in the deletion dialog** — the API verifies it, so the confirmation step and the API guard are the same step; there is no separate "are you sure" field.
- **Warn about downloadable purchases first** — purchased download links are removed with the account, unlike orders, which survive.
- **Surface the open-order refusal plainly** — a `422` on an account with a pending or processing order is not a validation slip; the shopper has to wait for those orders to finish.
- **Clear the stored tokens immediately after the call** — reusing them produces `401` on every endpoint, which is easy to misread as an outage.
- **Point shoppers who only want to stop emails at the newsletter opt-out** — the subscription survives account deletion, so deleting the account does not unsubscribe them.

## Related Resources

- [Get the Customer Profile](/api/rest-api/shop/customers/get-customer-profile) — read the authenticated customer's account details
- [Update the Customer Profile](/api/rest-api/shop/customers/update-customer-profile) — patch name, email, phone, and other profile fields
- [Log Out of the Current Session](/api/rest-api/shop/customers/customer-logout) — revoke the token used on the request
