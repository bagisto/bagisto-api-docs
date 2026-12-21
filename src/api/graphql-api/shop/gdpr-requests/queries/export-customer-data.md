---
outline: false
examples:
  - id: export-customer-data
    title: Export the Authenticated Customer Data
    description: Retrieve the authenticated customer's profile, saved addresses and orders as the GDPR data export.
    query: |
      query GdprData {
        gdprData {
          customer
          addresses
          orders
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "gdprData": {
            "customer": {
              "id": 7,
              "firstName": "Jane",
              "lastName": "Doe",
              "email": "jane@example.com",
              "gender": "Female",
              "dateOfBirth": "1991-04-18",
              "phone": "+1-202-555-0143"
            },
            "addresses": [
              {
                "first_name": "Jane",
                "last_name": "Doe",
                "gender": "Female",
                "company_name": "Acme Inc.",
                "address": "221B Baker Street",
                "city": "London",
                "state": "ENG",
                "country": "GB",
                "postcode": "NW16XE",
                "email": "jane@example.com",
                "phone": "+1-202-555-0143",
                "vat_id": "GB123456789",
                "default_address": 1
              }
            ],
            "orders": [
              {
                "id": 42,
                "increment_id": "1000042",
                "status": "processing",
                "channel_name": "Default",
                "customer_email": "jane@example.com",
                "customer_first_name": "Jane",
                "customer_last_name": "Doe",
                "shipping_title": "Flat Rate - Flat Rate",
                "shipping_method": "flatrate_flatrate",
                "coupon_code": null,
                "total_qty_ordered": 2,
                "order_currency_code": "USD",
                "grand_total": 109,
                "sub_total": 99,
                "tax_amount": 0,
                "shipping_amount": 10,
                "discount_amount": 0,
                "created_at": "2026-06-20T10:15:00.000000Z",
                "items": [
                  {
                    "id": 61,
                    "sku": "ACME-DRAWBAG-001",
                    "name": "Acme Drawstring Bag",
                    "type": "simple",
                    "qty_ordered": 2,
                    "qty_shipped": 0,
                    "qty_invoiced": 2,
                    "qty_canceled": 0,
                    "qty_refunded": 0,
                    "price": 49.5,
                    "total": 99
                  }
                ]
              }
            ]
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
---

# Export the Authenticated Customer Data

## About

The `gdprData` query returns everything the store holds about the **authenticated customer** — their profile, their saved addresses, and their orders with the items on each — as the data export a GDPR access request produces. It is the machine-readable counterpart of [Download GDPR Data PDF](/api/graphql-api/shop/gdpr-requests/queries/download-customer-data-pdf), which renders the same kind of export for a human to keep.

There are no arguments and no customer id: the export is always of the customer the token belongs to, which is why one customer can never export another's data.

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
| `customer` | `Iterable!` | The customer's profile. |
| `addresses` | `Iterable!` | The customer's saved addresses. |
| `orders` | `Iterable!` | The customer's orders, each with its items. |

`customer`, `addresses` and `orders` are **opaque JSON**, not object types. Select them as leaves — a selection set on any of the three is a schema error, because the schema declares no fields underneath them. Read the keys out of the decoded JSON instead; they are listed below.

### Keys inside `customer`

An object with these keys:

| Key | Description |
|-----|-------------|
| `id` | Numeric customer ID. |
| `firstName` | Given name. |
| `lastName` | Family name. |
| `email` | Account email address. |
| `gender` | Gender recorded on the profile, or `null`. |
| `dateOfBirth` | Date of birth as `YYYY-MM-DD`, or `null`. |
| `phone` | Phone number, or `null`. |

### Keys inside each entry of `addresses`

A list of objects, one per saved address, each with the address columns the store holds today: `first_name`, `last_name`, `gender`, `company_name`, `address`, `city`, `state`, `country`, `postcode`, `email`, `phone`, `vat_id`, `default_address`.

### Keys inside each entry of `orders`

A list of objects, one per order: `id`, `increment_id`, `status`, `channel_name`, `customer_email`, `customer_first_name`, `customer_last_name`, `shipping_title`, `shipping_method`, `coupon_code`, `total_qty_ordered`, `order_currency_code`, `grand_total`, `sub_total`, `tax_amount`, `shipping_amount`, `discount_amount`, `created_at`.

Each order also carries an `items` list, one object per ordered item, with: `id`, `sku`, `name`, `type`, `qty_ordered`, `qty_shipped`, `qty_invoiced`, `qty_canceled`, `qty_refunded`, `price`, `total`.

The three key lists are the columns the export selects today. Treat them as the shape of the data rather than as a contract the schema enforces — because the fields are opaque JSON, a store that adds a column will see it appear here without any schema change.

## Related Resources

- [Download GDPR Data PDF](/api/graphql-api/shop/gdpr-requests/queries/download-customer-data-pdf) — the same export rendered as a PDF
- [List GDPR Requests](/api/graphql-api/shop/gdpr-requests/queries/list-gdpr-requests) — the customer's own delete and update requests
- [GDPR Requests Overview](/api/graphql-api/shop/gdpr-requests/) — the feature flag and the request lifecycle
- [GDPR Workflow](/api/workflows/shop/gdpr) — where the export sits in a privacy-centre page
