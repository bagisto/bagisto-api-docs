---
outline: false
examples:
  - id: export-gdpr-data
    title: Export the Authenticated Customer Data
    description: Return the signed-in customer's profile, saved addresses and orders as one JSON document. No GDPR request has to exist first.
    request: |
      curl -X GET "http://localhost/api/shop/gdpr-data" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer <accessToken>"
    response: |
      HTTP/1.1 200 OK

      {
        "customer": {
          "id": 7,
          "firstName": "Jane",
          "lastName": "Doe",
          "email": "jane@example.com",
          "gender": "Female",
          "dateOfBirth": "1990-04-18",
          "phone": "2125551234"
        },
        "addresses": [
          {
            "first_name": "Jane",
            "last_name": "Doe",
            "gender": null,
            "company_name": "",
            "address": "123 Main St",
            "city": "Los Angeles",
            "state": "CA",
            "country": "US",
            "postcode": "90001",
            "email": "jane@example.com",
            "phone": "2125551234",
            "vat_id": null,
            "default_address": true
          }
        ],
        "orders": [
          {
            "id": 384,
            "increment_id": "383",
            "status": "pending",
            "channel_name": "Default",
            "customer_email": "jane@example.com",
            "customer_first_name": "Jane",
            "customer_last_name": "Doe",
            "shipping_title": "Flat Rate - Flat Rate",
            "shipping_method": "flatrate_flatrate",
            "coupon_code": null,
            "total_qty_ordered": 1,
            "order_currency_code": "USD",
            "grand_total": "65.9900",
            "sub_total": "55.9900",
            "tax_amount": "0.0000",
            "shipping_amount": "10.0000",
            "discount_amount": "0.0000",
            "created_at": "2026-06-25T10:30:00.000000Z",
            "items": [
              {
                "id": 279,
                "sku": "mj-coastal-hoodie",
                "name": "Coastal Breeze Men's Blue Zipper Hoodie",
                "type": "configurable",
                "qty_ordered": 1,
                "qty_shipped": 0,
                "qty_invoiced": 0,
                "qty_canceled": 0,
                "qty_refunded": 0,
                "price": "55.9900",
                "total": "55.9900"
              }
            ]
          }
        ]
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: No customer bearer token was sent, or the X-STOREFRONT-KEY header is missing (missing_key)
        solution: Send a valid storefront key, then log in and send the returned accessToken as Authorization Bearer.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.
      - error: 404 Not Found
        cause: GDPR is switched off in the store's admin configuration
        solution: Ask an admin to enable GDPR, or check GET /api/shop/gdpr-status before offering the export.

---

# Export the Authenticated Customer Data

Return everything the store holds about the signed-in customer as one JSON document: their profile, their saved addresses, and every order they have placed with the lines on each one. It is the machine-readable half of the right of access — a storefront calls it to render a "your data" screen or to hand the shopper a copy of their record.

The export is **unconditional**. It does not wait for a GDPR data request to be raised, reviewed or approved; a signed-in customer can call it at any time, as long as GDPR is switched on in the store's admin configuration. Only two things gate it: the customer token, and that setting.

## How this differs from a GDPR data request

The `/api/shop/gdpr-requests` endpoints and this one sit under the same feature flag and are easy to confuse. They do different jobs.

| | `GET /api/shop/gdpr-data` | `/api/shop/gdpr-requests` |
|---|---|---|
| What it is | The data itself | A ticket asking the store to delete or update the data |
| Needs a request record | No — nothing has to be raised first | Yes, that *is* the record |
| Needs admin approval | No | A `delete` or `update` request is fulfilled by an admin |
| What comes back | Profile, addresses and orders | The request's `id`, `type`, `status` and `message` |
| Effect on the account | None — it is a read | An approved `delete` request removes the account data |
| When GDPR is off | `404` | `400` |

Note the status codes differ for the same cause. Switching GDPR off makes this endpoint answer `404 Not Found`, while [Raise a GDPR Data Request](/api/rest-api/shop/gdpr-requests/create-gdpr-request) and its siblings answer `400 Bad Request`. Both carry the same `detail`, *"GDPR data requests are disabled. Please enable GDPR from the admin configuration."*, so a client that keys on the message rather than the status handles both.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/gdpr-data` | GET |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <accessToken>` of the signed-in customer |
| `Accept` | No | `application/json` |
| `X-Locale` / `X-Channel` / `X-Currency` | No | Declared on the operation, but they do not change this body — every field is a stored column of the customer's own records, not a translated or channel-scoped value. |

## Response Fields

`200 OK`, with three top-level keys. There is no wrapper object and no pagination: the whole history comes back in one document, however long it is.

| Key | Type | Description |
|-----|------|-------------|
| `customer` | object | The customer's profile. |
| `addresses` | array | The customer's saved address book. |
| `orders` | array | Every order the customer has placed, each with its lines. |

### `customer`

Seven fields, and only seven — the password hash, the API token and the rest of the row are never serialized.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Customer ID. |
| `firstName` / `lastName` | string | Name on the account. |
| `email` | string | Account email address. |
| `gender` | string | As stored on the account, or `null`. |
| `dateOfBirth` | string | `YYYY-MM-DD`, or `null` when none is on file. |
| `phone` | string | Phone number on the account, or `null`. |

### `addresses`

The customer's own saved addresses — the address book, filtered to `address_type = customer`. Addresses captured on an order are not in this array; they travel with the order on [Get an Order of the Customer](/api/rest-api/shop/customer-orders/get-customer-order).

| Field | Type | Description |
|-------|------|-------------|
| `first_name` / `last_name` / `gender` | string | Recipient details. |
| `company_name` | string | Company on the address. |
| `address` | string | The street lines. |
| `city` / `state` / `country` / `postcode` | string | Location. |
| `email` / `phone` | string | Contact details captured with the address. |
| `vat_id` | string | VAT identifier, or `null`. |
| `default_address` | boolean | `true` on the address the account treats as default. |

### `orders`

One entry per order, newest last — the array follows the natural row order, so a client that wants newest first sorts on `created_at` itself.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Internal order ID. |
| `increment_id` | string | The order number shown to the customer. |
| `status` | string | Order status — see [List the Customer's Orders](/api/rest-api/shop/customer-orders/get-customer-orders) for the values. |
| `channel_name` | string | Channel the order was placed on. |
| `customer_email` / `customer_first_name` / `customer_last_name` | string | Contact details captured at checkout. |
| `shipping_title` / `shipping_method` | string | Shipping label and method code. |
| `coupon_code` | string | Coupon applied at checkout, or `null`. |
| `total_qty_ordered` | integer | Sum of the ordered quantities. |
| `order_currency_code` | string | Currency the order was placed in. |
| `grand_total` / `sub_total` / `tax_amount` / `shipping_amount` / `discount_amount` | string | Money, as decimal strings in the order's currency. |
| `created_at` | string | When the order was placed. |
| `items` | array | The order lines, below. |

Each entry of `items` carries `id`, `sku`, `name`, `type`, `qty_ordered`, `qty_shipped`, `qty_invoiced`, `qty_canceled`, `qty_refunded`, `price` and `total`. The two money fields are decimal strings, like the order totals.

### Key casing

The three blocks are not cased alike. `customer` comes back camelCase, because the provider builds it field by field; `addresses` and `orders` keep the **snake_case column names** of the tables they were read from, because they are passed through as plain arrays and the serializer's name converter only renames an object's own properties. Read `customer.firstName` but `orders[].increment_id`, and do not normalise one from the other.

## Scope

Everything is scoped server-side to the bearer's own customer: orders are selected on `customer_id`, and addresses on both `customer_id` and the `customer` address type. There is no parameter that widens it, so this endpoint cannot be pointed at another account.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `200` | The export. |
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

Unlike the shipment and order endpoints, a *missing* customer token here answers `401`, not `403` — the provider raises an authentication failure rather than an authorization one. Handle both codes as "sign in again" and the difference stops mattering.

The operation declares no `429`, but one can still arrive: the per-customer request throttle is applied to every storefront call that carries a customer access token, and the storefront key has a limit of its own. Both are described on [Rate Limiting](/api/rate-limiting).

## Use Cases

- **A "download my data" screen** — call this endpoint for the on-screen copy, and [Download GDPR Data PDF](/api/rest-api/shop/gdpr-requests/download-gdpr-data-pdf) for the file the shopper keeps.
- **Checking the feature is on before offering the button** — [Check Whether GDPR Requests Are Enabled](/api/rest-api/shop/gdpr-requests/gdpr-status) answers without a customer token, so a storefront can hide the whole section rather than show a button that `404`s.
- **Handing over a record before a deletion** — pair the export with [Raise a GDPR Data Request](/api/rest-api/shop/gdpr-requests/create-gdpr-request) so the shopper has their copy before asking for the account data to go.

## Best Practices

- **Do not poll it.** The response is the customer's whole order history in one document and grows with the account; fetch it when the shopper asks, not on page load.
- **Treat it as sensitive.** It is the fullest customer payload the storefront API returns. Do not cache it, log it or write it to local storage.
- **Expect `null` across the profile.** `gender`, `dateOfBirth` and `phone` are all optional on a Bagisto account, so render around their absence.
- **Read money as strings.** `grand_total` and the rest arrive as decimal strings here, not as the numbers the customer-order endpoints return. Parse before arithmetic.

## Related Resources

- [Download GDPR Data PDF](/api/rest-api/shop/gdpr-requests/download-gdpr-data-pdf) — the same export as a PDF attachment
- [Check Whether GDPR Requests Are Enabled](/api/rest-api/shop/gdpr-requests/gdpr-status) — the setting that gates both
- [Raise a GDPR Data Request](/api/rest-api/shop/gdpr-requests/create-gdpr-request) — ask the store to delete or update the data
- [List the Customer's Own GDPR Data Requests](/api/rest-api/shop/gdpr-requests/list-gdpr-requests) — the request records, not the data
- [Get the Customer Profile](/api/rest-api/shop/customers/get-customer-profile) — the profile on its own
- [GDPR Data Requests](/api/rest-api/shop/gdpr-requests/) — the menu overview
