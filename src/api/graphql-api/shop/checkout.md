# Shop API - Checkout

Complete the checkout process and create orders.

The checkout is a sequence of mutations against the current cart. Each one saves a single step and answers under the `cart` payload key: address, then shipping method, then payment method, then the order itself.

## Save Checkout Address

Save the billing address — and, with `useForShipping`, the shipping address — for the current cart.

```graphql
mutation saveAddressCart($input: saveAddressCartInput!) {
  saveAddressCart(input: $input) {
    cart {
      id
      success
      message
      billingFirstName
      billingLastName
      billingAddress
      billingCity
      billingState
      billingCountry
      billingPostcode
      shippingFirstName
      shippingLastName
      shippingAddress
      shippingCity
      shippingState
      shippingCountry
      shippingPostcode
    }
  }
}
```

**Variables:**
```json
{
  "input": {
    "billingFirstName": "John",
    "billingLastName": "Doe",
    "billingEmail": "john@example.com",
    "billingAddress": "123 Main St",
    "billingCity": "New York",
    "billingState": "NY",
    "billingCountry": "US",
    "billingPostcode": "10001",
    "billingPhoneNumber": "2125551234",
    "useForShipping": true
  }
}
```

See [Set Checkout Address](/api/graphql-api/shop/mutations/set-billing-address) for the full field list and the separate-shipping-address variant.

## Estimate Shipping

Estimate shipping costs and cart totals for a destination before the address is saved.

```graphql
mutation estimateShippingCart($input: estimateShippingCartInput!) {
  estimateShippingCart(input: $input) {
    cart {
      id
      success
      message
      selectedShippingRate
      selectedShippingRateTitle
      shippingAmount
      formattedShippingAmount
      grandTotal
      formattedGrandTotal
    }
  }
}
```

**Variables:**
```json
{
  "input": {
    "country": "US",
    "state": "CA",
    "postcode": "90210",
    "shippingMethod": "flatrate_flatrate"
  }
}
```

The mutation accepts only `country`, `state`, `postcode` and `shippingMethod`. Read the full list of rates with the [Get Shipping Methods](/api/graphql-api/shop/queries/get-shipping-methods) query.

## Set Shipping Method

Select a shipping method for the order.

```graphql
mutation setShippingMethodCart($input: setShippingMethodCartInput!) {
  setShippingMethodCart(input: $input) {
    cart {
      id
      success
      message
      shippingMethod
    }
  }
}
```

**Variables:**
```json
{
  "input": {
    "shippingMethod": "flatrate_flatrate"
  }
}
```

`shippingMethod` is the only field this mutation accepts; the address must already be saved with `saveAddressCart`.

## Get Payment Methods

Retrieve the payment methods available for the current cart.

```graphql
query paymentMethods {
  paymentMethods {
    id
    _id
    method
    title
    description
    icon
    isAllowed
  }
}
```

The query takes no arguments and returns a list of `PaymentMethod` objects — it is not a connection, so there are no `edges` or `node` wrappers.

## Set Payment Method

Select a payment method for the order.

```graphql
mutation setPaymentMethodCart($input: setPaymentMethodCartInput!) {
  setPaymentMethodCart(input: $input) {
    cart {
      id
      success
      message
      paymentMethod
      paymentRedirectUrl
    }
  }
}
```

**Variables:**
```json
{
  "input": {
    "paymentMethod": "paypal",
    "paymentSuccessUrl": "https://myapp.com/payment/success",
    "paymentFailureUrl": "https://myapp.com/payment/failure",
    "paymentCancelUrl": "https://myapp.com/payment/cancel"
  }
}
```

## Place Order (Authenticated)

Place the order as an authenticated customer, from the checkout state already saved on the cart.

```graphql
mutation placeOrderCart($input: placeOrderCartInput!) {
  placeOrderCart(input: $input) {
    cart {
      id
      orderId
      redirect
      redirectUrl
      success
      message
    }
  }
}
```

**Variables:**
```json
{
  "input": {}
}
```

The mutation carries no address, shipping or payment fields — each of those was saved by an earlier step. See [Place Order](/api/graphql-api/shop/mutations/place-order) for the two outcomes and the prerequisites.

## Place Order (Guest)

A guest places the order through the same `placeOrderCart` mutation, against a guest cart. Send the Guest Cart Token `cartToken` from the [Create Cart mutation](/api/graphql-api/shop/mutations/create-cart) instead of a customer `Authorization` header; the document and variables are identical to the authenticated call above. The guest's address, shipping method and payment method are saved on that cart by the same `saveAddressCart`, `setShippingMethodCart` and `setPaymentMethodCart` mutations.

## Related Resources
- [Cart](/api/graphql-api/shop/cart)
- [Orders](/api/graphql-api/shop/queries/get-customer-orders)
- [Customers](/api/graphql-api/shop/customer/)
