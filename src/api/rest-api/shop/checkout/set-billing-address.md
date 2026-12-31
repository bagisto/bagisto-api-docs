---
outline: false
examples:
  - id: set-checkout-address-same
    title: Same Address for Billing and Shipping
    description: Save the checkout address with useForShipping true, which copies the billing fields to the shipping address. This is the common case.
    request: |
      curl -X POST "http://localhost/api/shop/cart/addresses" \
        -H "Content-Type: application/json" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer 62f2b3f5-a455-4c78-93ba-eabca63d32ec" \
        -d '{
              "billingFirstName": "Jane",
              "billingLastName": "Doe",
              "billingEmail": "jane@example.com",
              "billingAddress": "12 Market Street",
              "billingCity": "New York",
              "billingState": "NY",
              "billingCountry": "US",
              "billingPostcode": "10001",
              "billingPhoneNumber": "+12125550123",
              "useForShipping": true
            }'
    response: |
      HTTP/1.1 201 Created

      {
        "id": 268,
        "cartToken": "62f2b3f5-a455-4c78-93ba-eabca63d32ec",
        "customerId": null,
        "billingFirstName": "Jane",
        "billingLastName": "Doe",
        "billingEmail": "jane@example.com",
        "billingAddress": "12 Market Street",
        "billingCity": "New York",
        "billingCountry": "US",
        "billingState": "NY",
        "billingPostcode": "10001",
        "billingPhoneNumber": "+12125550123",
        "shippingFirstName": "Jane",
        "shippingLastName": "Doe",
        "shippingEmail": "jane@example.com",
        "shippingAddress": "12 Market Street",
        "shippingCity": "New York",
        "shippingCountry": "US",
        "shippingState": "NY",
        "shippingPostcode": "10001",
        "shippingPhoneNumber": "+12125550123",
        "success": true,
        "message": "Address saved successfully"
      }
    commonErrors:
      - error: 422 Unprocessable Entity — an address field is missing or invalid
        cause: A required billing field was omitted, for example by sending an addressId instead
        solution: Send the flat billing fields; there is no saved-address shortcut on this endpoint.
      - error: 400 Invalid input
        cause: The body is malformed, or carries a field the operation does not accept
        solution: Send only the billing, shipping and useForShipping fields listed below.
      - error: 403 Forbidden
        cause: The storefront key is invalid or inactive, or the bearer may not act on this cart
        solution: Send a valid storefront key and the token of a cart you own.

  - id: set-checkout-address-separate
    title: Ship to a Different Address
    description: Send useForShipping false together with the shipping fields when the parcel goes somewhere other than the billing address. Both addresses are saved by the same call.
    request: |
      curl -X POST "http://localhost/api/shop/cart/addresses" \
        -H "Content-Type: application/json" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer 62f2b3f5-a455-4c78-93ba-eabca63d32ec" \
        -d '{
              "billingFirstName": "Jane",
              "billingLastName": "Doe",
              "billingEmail": "jane@example.com",
              "billingAddress": "12 Market Street",
              "billingCity": "New York",
              "billingState": "NY",
              "billingCountry": "US",
              "billingPostcode": "10001",
              "billingPhoneNumber": "+12125550123",
              "useForShipping": false,
              "shippingFirstName": "John",
              "shippingLastName": "Smith",
              "shippingEmail": "john@example.com",
              "shippingAddress": "500 Union Avenue",
              "shippingCity": "Brooklyn",
              "shippingState": "NY",
              "shippingCountry": "US",
              "shippingPostcode": "11211",
              "shippingPhoneNumber": "+12125550188"
            }'
    response: |
      HTTP/1.1 201 Created

      {
        "id": 269,
        "cartToken": "62f2b3f5-a455-4c78-93ba-eabca63d32ec",
        "customerId": null,
        "billingFirstName": "Jane",
        "billingLastName": "Doe",
        "billingEmail": "jane@example.com",
        "billingAddress": "12 Market Street",
        "billingCity": "New York",
        "billingState": "NY",
        "billingCountry": "US",
        "billingPostcode": "10001",
        "billingPhoneNumber": "+12125550123",
        "shippingFirstName": "John",
        "shippingLastName": "Smith",
        "shippingEmail": "john@example.com",
        "shippingAddress": "500 Union Avenue",
        "shippingCity": "Brooklyn",
        "shippingState": "NY",
        "shippingCountry": "US",
        "shippingPostcode": "11211",
        "shippingPhoneNumber": "+12125550188",
        "success": true,
        "message": "Address saved successfully"
      }
    commonErrors:
      - error: 422 Unprocessable Entity — an address field is missing or invalid
        cause: useForShipping is false but the shipping fields were not supplied, or a required billing field was omitted
        solution: Send the full shipping block, or set useForShipping to true to reuse the billing address. Billing is always required.
      - error: 400 Invalid input
        cause: The body is malformed, or carries a field the operation does not accept
        solution: Send only the billing, shipping and useForShipping fields.

---

# Save the Billing and Shipping Addresses

Save the billing and shipping addresses onto the cart. This is the first step of checkout — shipping rates and payment methods are unavailable until it succeeds.

## Endpoint

```
POST /api/shop/cart/addresses
```

One endpoint saves both addresses. There is no separate billing and shipping call, and no way to reference a saved address by ID — the fields are always sent in full. Both cases are covered here: shipping to the billing address, and shipping somewhere else.

## How the two addresses relate

| `useForShipping` | What to send | Result |
|------------------|--------------|--------|
| `true` | Billing fields only | The billing address is copied to the shipping address. |
| `false` | Billing fields **and** the full shipping block | The two are stored separately. |

Omitting the shipping block while `useForShipping` is `false` fails the call — the shipping fields are not optional in that mode.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Content-Type` | Yes | `application/json` |
| `Accept` | Yes | `application/json` |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <cartToken>` for a guest, or the customer's Bearer token when signed in |

## Request Body

The fields below are the whole of what this operation accepts.

### Billing fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `billingFirstName` | string | Yes | First name on the billing address. |
| `billingLastName` | string | Yes | Last name. |
| `billingEmail` | string | Yes | Email the order confirmation goes to. |
| `billingAddress` | string | Yes | Street address. |
| `billingCity` | string | Yes | City. |
| `billingState` | string | Yes | State or region code. |
| `billingCountry` | string | Yes | Two-letter country code. |
| `billingPostcode` | string | Yes | Postal code. |
| `billingPhoneNumber` | string | Yes | Contact number. |
| `billingCompanyName` | string | No | Company, for business orders. |
| `billingVatId` | string | No | VAT registration number, for business orders. |

### Shipping fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `useForShipping` | boolean | No | `true` copies the billing address to the shipping address. Send `false` and the `shipping*` fields to ship elsewhere. |
| `shippingFirstName` | string | When `useForShipping` is false | First name at the delivery address. |
| `shippingLastName` | string | When `useForShipping` is false | Last name. |
| `shippingEmail` | string | When `useForShipping` is false | Contact email for the delivery. |
| `shippingAddress` | string | When `useForShipping` is false | Street address. |
| `shippingCity` | string | When `useForShipping` is false | City. |
| `shippingState` | string | When `useForShipping` is false | State or region code. |
| `shippingCountry` | string | When `useForShipping` is false | Two-letter country code. |
| `shippingPostcode` | string | When `useForShipping` is false | Postal code. |
| `shippingPhoneNumber` | string | When `useForShipping` is false | Contact number for the courier. |
| `shippingCompanyName` | string | No | Company at the delivery address. |

The shipping block takes no `shippingVatId` — VAT is captured on the billing address only.

### Fields the later steps own

The shipping method and the payment method are **not** accepted here. Save them with [Select the Shipping Method](/api/rest-api/shop/checkout/set-shipping-method) and [Select the Payment Method](/api/rest-api/shop/checkout/set-payment-method), which also own `paymentSuccessUrl`, `paymentFailureUrl` and `paymentCancelUrl`. Sending any of them in this body is rejected as invalid input.

## Response

The saved address block, returned as a bare object, with `success` and `message` alongside. When `useForShipping` is `true` the `shipping*` fields echo the billing values. [Get the Billing and Shipping Addresses](/api/rest-api/shop/checkout/get-addresses) reads the same shape back later.

## Use Cases

- **Guest checkout** — collect the address in a form and post it with the cart token; no account is needed.
- **Ship to a different address** — send `useForShipping: false` with the full shipping block.
- **Gift orders** — bill the buyer, deliver to the recipient.
- **Business deliveries** — invoice a head office while shipping to a branch, using `shippingCompanyName`.
- **Signed-in checkout** — send the customer's Bearer token instead of the cart token. The fields are still sent in full; read the customer's saved addresses with [Get All Customer Addresses](/api/rest-api/shop/customers/get-customer-addresses) and prefill the form from one.

## Best Practices

1. **Send every required billing field** — a missing one fails the call with `422`
2. **Send both blocks in one call** — there is no way to add a shipping address to an already-saved billing address without re-sending it
3. **Set `useForShipping` explicitly** — leaving it out with no shipping block behaves as an incomplete address
4. **Do not send `addressId`** — the endpoint has no saved-address shortcut, and an ID-only body fails
5. **Use ISO codes for `billingCountry` and `billingState`** — `US` and `NY`, not full names
6. **Re-read shipping methods after any address change** — available rates and their prices depend on the destination
7. **Post the address before reading rates or payment methods** — both return an empty array until it exists

## Related Resources

- [Get the Billing and Shipping Addresses](/api/rest-api/shop/checkout/get-addresses) — read back the addresses saved on the cart
- [Get the Available Shipping Methods](/api/rest-api/shop/checkout/get-shipping-methods) — the rates available for the saved address
- [Select the Shipping Method](/api/rest-api/shop/checkout/set-shipping-method) — save the chosen rate on the cart
- [Place the Order](/api/rest-api/shop/checkout/place-order) — turn the prepared cart into an order
