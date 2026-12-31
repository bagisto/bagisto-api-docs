---
outline: false
examples:
  - id: get-checkout-addresses
    title: Get the Billing and Shipping Addresses
    description: Read back the billing and shipping addresses saved on the cart, in the shape the save call stores them.
    request: |
      GET /api/shop/cart/addresses
      Content-Type: application/json
      X-STOREFRONT-KEY: pk_storefront_PvlE42nWGsKRVIf8bDlJngTPAdWAZbIy
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    response: |
      HTTP/1.1 200 OK

      {
        "id": 281,
        "cartToken": "62f2b3f5-a455-4c78-93ba-eabca63d32ec",
        "customerId": null,
        "billingFirstName": "Jane",
        "billingLastName": "Doe",
        "billingEmail": "jane@example.com",
        "billingCompanyName": null,
        "billingVatId": null,
        "billingAddress": "12 Elm Street",
        "billingCity": "New York",
        "billingCountry": "US",
        "billingState": "NY",
        "billingPostcode": "10001",
        "billingPhoneNumber": "12125550111",
        "shippingFirstName": "Jane",
        "shippingLastName": "Doe",
        "shippingEmail": "jane@example.com",
        "shippingCompanyName": null,
        "shippingAddress": "12 Elm Street",
        "shippingCity": "New York",
        "shippingCountry": "US",
        "shippingState": "NY",
        "shippingPostcode": "10001",
        "shippingPhoneNumber": "12125550111",
        "success": true,
        "message": "Address retrieved successfully"
      }
    commonErrors:
      - error: Every address field reads null
        cause: No address has been saved on this cart yet
        solution: Save one with Save the Billing and Shipping Addresses; an unsaved address is a 200 with null fields, not an error
      - error: 401 Unauthorized
        cause: The bearer token names no cart
        solution: Create a cart and add an item before starting checkout
      - error: 401 Unauthorized
        cause: No Bearer token was sent
        solution: Send the cartToken from Create a Cart, or a logged-in customer's token

---

# Get the Billing and Shipping Addresses

Read back the billing and shipping addresses saved on the cart the bearer token names, in the shape [Save the Billing and Shipping Addresses](/api/rest-api/shop/checkout/set-billing-address) stores them. This endpoint returns what was previously saved — it does not create anything.

## Endpoint

```
GET /api/shop/cart/addresses
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Accept` | Yes | application/json |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | The cart's own token as a Bearer token, or a logged-in customer's token. |

## Response Fields (200 OK)

**One object**, not a list: the billing and shipping addresses sit side by side on it as the flat `billing*` and `shipping*` fields the save call takes. A field of an address that is not saved yet is `null`.

This is not the customer's address book; that is [Get All Customer Addresses](/api/rest-api/shop/customers/get-customer-addresses).

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | The cart-address record ID. |
| `cartToken` | string | The token of the cart the addresses belong to. |
| `customerId` | integer | The customer the cart belongs to, `null` for a guest. |
| `billingFirstName` / `billingLastName` | string | Name on the billing address. |
| `billingEmail` | string | Email the order confirmation goes to. |
| `billingAddress` | string | Billing street address. |
| `billingCity` / `billingState` / `billingCountry` / `billingPostcode` | string | Billing location. |
| `billingPhoneNumber` | string | Billing contact number. |
| `billingCompanyName` / `billingVatId` | string | Optional billing details, `null` when not supplied. |
| `shippingFirstName` / `shippingLastName` | string | Name at the delivery address. |
| `shippingEmail` | string | Contact email for the delivery. |
| `shippingAddress` | string | Delivery street address. |
| `shippingCity` / `shippingState` / `shippingCountry` / `shippingPostcode` | string | Delivery location. |
| `shippingPhoneNumber` | string | Contact number for the courier. |
| `shippingCompanyName` | string | Company at the delivery address, `null` when not supplied. |
| `success` | boolean | `true` when the record was read. |
| `message` | string | `Address retrieved successfully`. |

Before the address step runs, the fields read `null` rather than the call failing.

## Use Cases

- **Re-render the checkout review step** — read both addresses back after a page reload without re-asking the shopper.
- **Confirm "ship to billing" took effect** — with `useForShipping` sent as `true`, the `shipping*` fields echo the billing values.

## Best Practices

- **Read the `billing*` and `shipping*` fields directly** — they are one flat object, so there is no list to index into and no `addressType` to switch on.
- **Treat all-`null` fields as "step not done"** — that is a normal state before the address is saved, not an error.
- **Expect `401` for a token that names no cart** — an unknown or spent guest cart token ends that cart, so create a new one.

## Related Resources

- [Save the Billing and Shipping Addresses](/api/rest-api/shop/checkout/set-billing-address) — save the billing address, and optionally a separate delivery address
- [Save the Billing and Shipping Addresses](/api/rest-api/shop/checkout/set-billing-address) — save both checkout addresses in one call
- [Get the Available Shipping Methods](/api/rest-api/shop/checkout/get-shipping-methods) — the rates available for the saved address

This endpoint returns only the addresses attached to the current cart. It is not the customer's address book — read that with [Get All Customer Addresses](/api/rest-api/shop/customers/get-customer-addresses).
