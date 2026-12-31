# Shop API Reference

This page is a tour of the storefront GraphQL schema. It walks each area a shopper moves
through — categories, the catalog, the cart, checkout, the customer account, orders, reviews and
the wishlist — and gives one runnable operation per job, so you can see how the surface fits
together before you open the reference page for a single endpoint.

Every operation here runs against `POST /api/graphql` and is written the way the schema declares it
on v3.0.0-beta1. The per-operation pages — [Queries](/api/graphql-api/shop/queries/get-products) and
[Mutations](/api/graphql-api/shop/mutations/add-to-cart) — carry the full argument lists and error
cases.

## What the Shop API Is For

- **Headless storefronts** built on React, Vue, Angular or Next.js
- **Mobile applications** on iOS and Android
- **Progressive web apps** and other mobile-web hybrids
- **Third-party integrations** that shop on a customer's behalf

## Authentication

Storefront requests carry one required header and, depending on who is shopping, one bearer token.

### The Storefront Key

Every `/api/shop/*` request and every `POST /api/graphql` operation but introspection needs the
storefront key:

```bash
X-STOREFRONT-KEY: <your storefront key>
```

A missing key is `401 missing_key`; a key that is unknown, inactive or used from an unlisted IP is
`403 invalid_key`; a key over its limit is `429 rate_limit_exceeded`. See the
[Storefront API Key Management Guide](/api/storefront-api-key-management-guide).

### A Guest Cart Token

A guest's cart is addressed by a token rather than an id. `createCart` mints one:

```graphql
mutation CreateCart {
  createCart(input: {}) {
    cart {
      id
      cartToken
      sessionToken
      isGuest
      success
      message
    }
  }
}
```

Send the `cartToken` back as a bearer on every later cart call:

```bash
Authorization: Bearer <cartToken>
```

### A Customer Access Token

A signed-in customer gets a JWT access token and a single-use refresh token. Customers no longer
use Sanctum tokens, and `customers.token` and `api_token` are not accepted as bearers.

```graphql
mutation CreateCustomerSession($input: createCustomerSessionInput!) {
  createCustomerSession(input: $input) {
    customerSession {
      tokenType
      accessToken
      expiresIn
      accessTokenExpiresAt
      refreshToken
      refreshTokenExpiresAt
      session
      customer
      cartId
      success
      message
    }
  }
}
```

```json
{
  "input": {
    "email": "john@example.com",
    "password": "SecurePassword123!",
    "deviceName": "iPhone 15",
    "clientType": "mobile",
    "guestCartToken": "9f1c7f1e-5b1a-4f0e-9a2c-2b8a0c7d41ef"
  }
}
```

`session` and `customer` are `Iterable` scalars — select them as plain fields, with no subselection.
Passing `guestCartToken` merges that guest cart into the customer's cart and returns its id in
`cartId`. `token` repeats `accessToken` for one release; read `accessToken`.

An access token lives 15 minutes by default and is tied to the channel it was issued on. Renew it
with `refreshCustomerSession`, which needs the storefront key only — no bearer:

```graphql
mutation RefreshCustomerSession($refreshToken: String!) {
  refreshCustomerSession(input: { refreshToken: $refreshToken }) {
    customerSession {
      tokenType
      accessToken
      expiresIn
      accessTokenExpiresAt
      refreshToken
      refreshTokenExpiresAt
    }
  }
}
```

A refresh token is single-use: the answer carries a new one, and the old one stops working.

A refused sign-in is an HTTP error — `401 invalid_credentials`, `403 account_inactive`,
`403 account_unverified` or `429 too_many_login_attempts` — not a `201` with `success: false`.
[Authentication](/api/graphql-api/authentication) covers `createSocialCustomerSession`,
`verifyCustomerSession`, `deleteCurrentCustomerSession`, `deleteAllCustomerSession` and
`deleteCustomerSession`.

## Identifiers

- **`id`** is the IRI — an opaque string such as `/api/shop/products/12`. Send it back verbatim.
- **`_id`** is the numeric primary key, and is what arguments like `productId` and `product_id`
  expect.

IRIs changed in v3.0.0-beta1, so one stored from an earlier release has to be re-fetched rather than
rewritten. See [Identifiers](/api/graphql-api/identifiers).

## Categories

### Get the Category Tree

`treeCategories` returns active categories as a nested list rather than a connection. With
`parentId` it returns that category's descendants, without the category itself:

```graphql
query TreeCategories($parentId: Int) {
  treeCategories(parentId: $parentId) {
    id
    _id
    position
    status
    displayMode
    logoUrl
    bannerUrl
    url
    translation {
      name
      slug
      urlPath
      metaTitle
      metaDescription
      metaKeywords
    }
    children {
      edges {
        node {
          id
          _id
          position
          translation {
            name
            slug
            urlPath
          }
          children {
            edges {
              node {
                id
                translation {
                  name
                  slug
                }
              }
            }
          }
        }
      }
    }
  }
}
```

```json
{
  "data": {
    "treeCategories": [
      {
        "id": "/api/shop/categories/2",
        "_id": 2,
        "position": 1,
        "status": true,
        "displayMode": "products_and_description",
        "logoUrl": null,
        "bannerUrl": null,
        "url": "electronics",
        "translation": {
          "name": "Electronics",
          "slug": "electronics",
          "urlPath": "electronics",
          "metaTitle": null,
          "metaDescription": null,
          "metaKeywords": null
        },
        "children": {
          "edges": [
            {
              "node": {
                "id": "/api/shop/categories/3",
                "_id": 3,
                "position": 1,
                "translation": {
                  "name": "Smartphones",
                  "slug": "smartphones",
                  "urlPath": "electronics/smartphones"
                },
                "children": { "edges": [] }
              }
            }
          ]
        }
      }
    ]
  }
}
```

Per-locale values live on `translation` (the current locale) and `translations` (every locale), not
on the category itself.

### Get Products in a Category

The catalog filter is a JSON string, so a category is one key inside it:

```graphql
query CategoryProducts($filter: String, $first: Int, $channel: String) {
  products(filter: $filter, first: $first, channel: $channel) {
    totalCount
    pageInfo {
      hasNextPage
      hasPreviousPage
      startCursor
      endCursor
    }
    edges {
      cursor
      node {
        id
        _id
        name
        sku
        urlKey
        shortDescription
        price
        formattedPrice
        specialPrice
        formattedSpecialPrice
        isSaleable
        new
        featured
        baseImageUrl
      }
    }
  }
}
```

```json
{ "filter": "{\"category_id\": 2}", "first": 20, "channel": "default" }
```

### Get a Category's Filters

```graphql
query CategoryAttributeFilters($categoryId: Int, $first: Int) {
  categoryAttributeFilters(categoryId: $categoryId, first: $first) {
    edges {
      node {
        id
        code
        type
        adminName
        options {
          edges {
            node {
              id
              swatchValue
              translation {
                label
              }
            }
          }
        }
      }
    }
  }
}
```

## Products

A product is returned only when the storefront would show it — in channel, enabled and visible
individually. The `cost` field is no longer returned on any product shape.

### Get the Product Listing

```graphql
query Products($first: Int, $after: String, $channel: String, $locale: String) {
  products(first: $first, after: $after, channel: $channel, locale: $locale) {
    totalCount
    pageInfo {
      hasNextPage
      endCursor
    }
    edges {
      node {
        id
        _id
        name
        sku
        type
        urlKey
        shortDescription
        description
        price
        formattedPrice
        specialPrice
        minimumPrice
        formattedMinimumPrice
        maximumPrice
        status
        weight
        isSaleable
        averageRating
        reviewsCount
        metaTitle
        metaDescription
        metaKeywords
        new
        featured
        images {
          edges {
            node {
              id
              type
              path
              publicPath
              position
            }
          }
        }
        videos {
          edges {
            node {
              id
              type
              path
              publicPath
            }
          }
        }
        attributeValues {
          edges {
            node {
              value
              attribute {
                code
                adminName
              }
            }
          }
        }
      }
    }
  }
}
```

`first` defaults to 30 and is capped at 50, and `first: 0` returns an empty page. Product media and
attribute values are connections on the product — there is no flat `productFlat` object.

### Get a Product

One query reads a product by whichever identifier you have. Pass exactly one of `id`, `sku` or
`urlKey`:

```graphql
query Product($id: ID, $sku: String, $urlKey: String, $channel: String, $locale: String) {
  product(id: $id, sku: $sku, urlKey: $urlKey, channel: $channel, locale: $locale) {
    id
    _id
    name
    sku
    type
    urlKey
    description
    shortDescription
    price
    formattedPrice
    specialPrice
    specialPriceFrom
    specialPriceTo
    weight
    status
    isSaleable
    averageRating
    reviewsCount
    createdAt
    updatedAt
    images {
      edges {
        node {
          id
          type
          publicPath
          position
        }
      }
    }
    attributeValues {
      edges {
        node {
          value
          attribute {
            code
            adminName
          }
        }
      }
    }
    approvedReviews(first: 10) {
      totalCount
      pageInfo {
        hasNextPage
      }
      edges {
        node {
          id
          title
          rating
          comment
          name
          createdAt
        }
      }
    }
    categories {
      edges {
        node {
          id
          translation {
            name
            slug
          }
        }
      }
    }
  }
}
```

```json
{ "sku": "sku-123", "channel": "default", "locale": "en" }
```

```json
{ "urlKey": "awesome-product-name" }
```

### Search Products

```graphql
query SearchProducts($query: String, $first: Int) {
  products(query: $query, first: $first) {
    totalCount
    edges {
      node {
        id
        name
        sku
        price
        formattedPrice
        urlKey
      }
    }
  }
}
```

```json
{ "query": "laptop", "first": 20 }
```

`query` matches SKU and name partially. To search from a photo, send it to `createImageSearch` as a
base64 `image` — the mutation answers with `keywords`, which you then feed back into
`products(query:)`.

### Filter and Sort Products

```graphql
query FilterProducts($filter: String, $sortKey: String, $reverse: Boolean, $first: Int) {
  products(filter: $filter, sortKey: $sortKey, reverse: $reverse, first: $first) {
    totalCount
    edges {
      node {
        id
        name
        sku
        price
        formattedPrice
        averageRating
        totalRating
      }
    }
  }
}
```

```json
{
  "filter": "{\"type\": \"configurable\", \"price\": \"100,500\", \"color\": \"1,2\"}",
  "sortKey": "PRICE",
  "reverse": false,
  "first": 20
}
```

**Sorting.** `sortKey` is `TITLE` (or `NAME`), `CREATED_AT`, `UPDATED_AT`, `PRICE` or `ID`, which is
the default. Sorting is ascending unless `reverse` is `true`. The catalog takes no `sort`/`order`
pair — that is the REST listing's spelling, and on GraphQL only `wishlists` uses it.

**Filtering.** `filter` is a JSON object passed as a string. It accepts `type`, `sku`, `name`,
`category_id`, `price` as a `from,to` pair, and any filterable attribute by its code, with option
ids as the value. Read the filters a category offers from `categoryAttributeFilters`.

### Get a Configurable Product's Variants

```graphql
query ConfigurableProduct($id: ID!) {
  product(id: $id) {
    id
    name
    type
    minimumPrice
    formattedMinimumPrice
    variants {
      edges {
        node {
          id
          _id
          sku
          name
          price
          formattedPrice
          weight
          isSaleable
          images {
            edges {
              node {
                publicPath
              }
            }
          }
          attributeValues {
            edges {
              node {
                value
                attribute {
                  code
                  adminName
                }
              }
            }
          }
        }
      }
    }
    superAttributes {
      edges {
        node {
          id
          code
          adminName
          swatchType
          options {
            edges {
              node {
                id
                _id
                swatchValue
                translation {
                  label
                }
              }
            }
          }
        }
      }
    }
  }
}
```

### Get an Attribute

The attribute query takes an id rather than a code, so look the code up through the category's
filters or the product's `attributeValues` first:

```graphql
query Attribute($id: ID!) {
  attribute(id: $id) {
    id
    _id
    code
    adminName
    type
    swatchType
    isFilterable
    isConfigurable
    translation {
      name
    }
    options {
      edges {
        node {
          id
          _id
          swatchValue
          swatchValueUrl
          sortOrder
          translation {
            label
          }
        }
      }
    }
  }
}
```

## Shopping Cart

The cart is resolved from the bearer token — the guest cart token or the customer's access token —
so no cart mutation takes a `cartId`. That is the single biggest change in v3.0.0-beta1 for a storefront
client: every cart call that used to pass one now passes nothing but the item it acts on.

### Create a Cart

```graphql
mutation CreateCart {
  createCart(input: {}) {
    cart {
      id
      _id
      cartToken
      sessionToken
      isGuest
      itemsCount
      itemsQty
      grandTotal
      success
      message
    }
  }
}
```

Called without an `Authorization` header it creates a guest cart and returns a `cartToken`. Called
with a customer's access token it returns that customer's cart, and `isGuest` is `false`.

### Add an Item to the Cart

```graphql
mutation AddItemCart($input: addItemCartInput!) {
  addItemCart(input: $input) {
    cart {
      id
      _id
      itemsCount
      itemsQty
      grandTotal
      formattedGrandTotal
      success
      message
      items {
        edges {
          node {
            id
            _id
            productId
            name
            sku
            quantity
            price
            formattedPrice
            total
          }
        }
      }
    }
  }
}
```

```json
{
  "input": {
    "productId": 12,
    "quantity": 2,
    "superAttribute": { "23": 1, "24": 5 }
  }
}
```

`superAttribute` maps attribute id to option id for a configurable product.
`selectedConfigurableOption` names the variant directly when you already know it.
`bundleOptions`, `groupedQty`, `links`, `customizableOptions`, `booking` and `isBuyNow` cover the
other product types.

### Update an Item's Quantity

```graphql
mutation UpdateItemCart($cartItemId: Int!, $quantity: Int!) {
  updateItemCart(input: { cartItemId: $cartItemId, quantity: $quantity }) {
    cart {
      id
      itemsCount
      itemsQty
      grandTotal
      success
      message
      items {
        edges {
          node {
            id
            quantity
            total
          }
        }
      }
    }
  }
}
```

### Remove an Item from the Cart

```graphql
mutation RemoveItemCart($cartItemId: Int!) {
  removeItemCart(input: { cartItemId: $cartItemId }) {
    cart {
      id
      itemsCount
      grandTotal
      success
      message
    }
  }
}
```

`removeItemsCart(input: { itemIds: [...] })` removes several items in one call.

### Get the Cart

```graphql
query Cart {
  cart {
    id
    _id
    cartToken
    isGuest
    itemsCount
    itemsQty
    subtotal
    formattedSubtotal
    taxTotal
    shippingAmount
    discountAmount
    grandTotal
    formattedGrandTotal
    couponCode
    selectedShippingRate
    selectedShippingRateTitle
    paymentMethod
    paymentMethodTitle
    billingAddress
    shippingAddress
    haveStockableItems
    success
    message
    items {
      edges {
        node {
          id
          _id
          productId
          name
          sku
          productUrlKey
          baseImage
          quantity
          canChangeQty
          price
          formattedPrice
          total
          formattedTotal
          options
        }
      }
    }
  }
}
```

The query takes no arguments — it reads the cart the bearer token resolves to. `billingAddress`,
`shippingAddress` and an item's `options` are `Iterable` scalars, so they take no subselection.

### Merge a Guest Cart into a Customer Cart

```graphql
mutation MergeCart($guestCartToken: String, $cartId: Int) {
  mergeCart(input: { guestCartToken: $guestCartToken, cartId: $cartId }) {
    cart {
      id
      _id
      isGuest
      itemsCount
      grandTotal
      success
      message
    }
  }
}
```

Run it with the customer's access token. The merge needs `guestCartToken` — a bare `cartId` is not
enough. Passing `guestCartToken` to `createCustomerSession` does the same thing at sign-in.

### Apply a Coupon

```graphql
mutation ApplyCouponCart($couponCode: String!) {
  applyCouponCart(input: { couponCode: $couponCode }) {
    cart {
      id
      couponCode
      discountAmount
      formattedDiscountAmount
      grandTotal
      success
      message
    }
  }
}
```

### Remove a Coupon

```graphql
mutation RemoveCouponCart {
  removeCouponCart(input: {}) {
    cart {
      id
      couponCode
      discountAmount
      grandTotal
      success
      message
    }
  }
}
```

### Estimate Shipping

```graphql
mutation EstimateShippingCart($country: String, $state: String, $postcode: String) {
  estimateShippingCart(input: { country: $country, state: $state, postcode: $postcode }) {
    cart {
      id
      shippingAmount
      formattedShippingAmount
      taxTotal
      grandTotal
      formattedGrandTotal
      selectedShippingRate
      selectedShippingRateTitle
      success
      message
    }
  }
}
```

```json
{ "country": "US", "state": "CA", "postcode": "90210" }
```

The estimate is applied to the cart and answers with the cart's new totals. Pass
`shippingMethod` to estimate one specific rate. To list the rates themselves, use `shippingRates`.

### Move Cart Items to the Wishlist

```graphql
mutation MoveItemsToWishlistCart($itemIds: Iterable!, $quantities: Iterable) {
  moveItemsToWishlistCart(input: { itemIds: $itemIds, quantities: $quantities }) {
    cart {
      id
      itemsCount
      grandTotal
      success
      message
    }
  }
}
```

```json
{ "itemIds": [41], "quantities": { "41": 1 } }
```

This answers under `cart`, because it is a cart mutation — the cart is what changed. The mutation
that goes the other way, `moveToCartWishlist`, answers under `wishlist`.

## Checkout

Checkout is four mutations on the same cart, in order: address, shipping method, payment method,
place order. None of them takes a cart id.

### Save the Checkout Address

```graphql
mutation SaveAddressCart($input: saveAddressCartInput!) {
  saveAddressCart(input: $input) {
    cart {
      id
      success
      message
      billingFirstName
      billingLastName
      billingEmail
      billingAddress
      billingCity
      billingState
      billingCountry
      billingPostcode
      shippingFirstName
      shippingCity
    }
  }
}
```

```json
{
  "input": {
    "billingFirstName": "John",
    "billingLastName": "Doe",
    "billingEmail": "john@example.com",
    "billingAddress": "123 Main Street",
    "billingCity": "New York",
    "billingState": "NY",
    "billingCountry": "US",
    "billingPostcode": "10001",
    "billingPhoneNumber": "2125551234",
    "useForShipping": true
  }
}
```

With `useForShipping: false`, pass the matching `shipping*` fields as well. The saved address reads
back from the `cartAddress` query, and this mutation answers under `cart` even though the query is
`cartAddress`.

### List the Shipping Rates

```graphql
query ShippingRates {
  shippingRates {
    id
    code
    carrier
    carrierTitle
    method
    methodTitle
    methodDescription
    price
    formattedPrice
    basePrice
  }
}
```

### Set the Shipping Method

```graphql
mutation SetShippingMethodCart($shippingMethod: String!) {
  setShippingMethodCart(input: { shippingMethod: $shippingMethod }) {
    cart {
      id
      shippingMethod
      success
      message
    }
  }
}
```

```json
{ "shippingMethod": "flatrate_flatrate" }
```

A method the cart does not offer is refused with *Invalid or unavailable shipping method*, so take
the value from `shippingRates` rather than hard-coding it.

### List the Payment Methods

```graphql
query PaymentMethods {
  paymentMethods {
    id
    method
    title
    description
    icon
    isAllowed
    additionalData
  }
}
```

### Set the Payment Method

```graphql
mutation SetPaymentMethodCart($paymentMethod: String!) {
  setPaymentMethodCart(input: { paymentMethod: $paymentMethod }) {
    cart {
      id
      paymentMethod
      paymentGatewayUrl
      paymentRedirectUrl
      paymentData
      success
      message
    }
  }
}
```

```json
{ "paymentMethod": "cashondelivery" }
```

`paymentCancelUrl`, `paymentFailureUrl` and `paymentSuccessUrl` tell a redirecting gateway where to
send the shopper back.

### Place the Order

```graphql
mutation PlaceOrderCart {
  placeOrderCart(input: {}) {
    cart {
      id
      success
      message
      orderId
      redirect
      redirectUrl
      cartToken
    }
  }
}
```

```json
{
  "data": {
    "placeOrderCart": {
      "cart": {
        "id": "/api/shop/cart",
        "success": true,
        "message": "Order placed successfully",
        "orderId": "41",
        "redirect": false,
        "redirectUrl": null,
        "cartToken": null
      }
    }
  }
}
```

One mutation places the order for a guest and for a signed-in customer alike — the bearer token
decides which. There is no separate guest order mutation. When the payment method redirects,
`redirect` is `true` and `redirectUrl` is where to send the shopper; `initiatePaymentCart` and
`confirmPaymentCart` handle a gateway that needs a session of its own.

Read the thank-you text with `checkoutMessage(orderId:)`.

## Customers

### Register a Customer

```graphql
mutation CreateCustomer($input: createCustomerInput!) {
  createCustomer(input: $input) {
    customer {
      id
      _id
      firstName
      lastName
      email
      phone
      status
      accessToken
      expiresIn
      refreshToken
      message
    }
  }
}
```

```json
{
  "input": {
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "password": "SecurePassword123!",
    "confirmPassword": "SecurePassword123!",
    "subscribedToNewsLetter": true
  }
}
```

Registration returns a token pair, so a newly registered customer is signed in. When email
verification is on, finish with `confirmCustomerVerification`, and resend the mail with
`resendCustomerVerification`.

### Get the Customer Profile

```graphql
query CustomerProfile {
  customerProfile {
    id
    _id
    firstName
    lastName
    email
    phone
    gender
    dateOfBirth
    image
    status
    isVerified
    isSuspended
    subscribedToNewsLetter
    customerGroupId
    customerGroupCode
    customerGroupName
    success
    message
  }
}
```

Addresses are their own query rather than a field on the profile:

```graphql
query CustomerAddresses($first: Int) {
  customerAddresses(first: $first) {
    totalCount
    edges {
      node {
        id
        _id
        firstName
        lastName
        address
        city
        state
        country
        postcode
        phone
        companyName
        vatId
        defaultAddress
      }
    }
  }
}
```

### Update the Customer Profile

```graphql
mutation UpdateCustomerProfile($input: updateCustomerProfileInput!) {
  updateCustomerProfile(input: $input) {
    customerProfile {
      id
      _id
      firstName
      lastName
      email
      gender
      dateOfBirth
      subscribedToNewsLetter
      success
      message
    }
  }
}
```

```json
{
  "input": {
    "firstName": "Jane",
    "lastName": "Smith",
    "email": "jane@example.com",
    "gender": "Female",
    "dateOfBirth": "1990-05-15"
  }
}
```

### Change the Password

Changing the password is the profile mutation with the password fields, not a mutation of its own.
`currentPassword` is required, and a wrong one is refused:

```graphql
mutation ChangeCustomerPassword($input: updateCustomerProfileInput!) {
  updateCustomerProfile(input: $input) {
    customerProfile {
      id
      success
      message
    }
  }
}
```

```json
{
  "input": {
    "currentPassword": "OldPassword123!",
    "password": "NewPassword456!",
    "confirmPassword": "NewPassword456!"
  }
}
```

### Add a Customer Address

```graphql
mutation CreateCustomerAddress($input: createCustomerAddressInput!) {
  createCustomerAddress(input: $input) {
    customerAddress {
      id
      _id
      addressId
      firstName
      lastName
      address1
      city
      state
      country
      postcode
      phone
      defaultAddress
    }
  }
}
```

```json
{
  "input": {
    "firstName": "John",
    "lastName": "Doe",
    "address1": "456 Oak Avenue",
    "address2": "Apt 3",
    "city": "Los Angeles",
    "state": "CA",
    "country": "US",
    "postcode": "90001",
    "phone": "2105551234",
    "defaultAddress": true
  }
}
```

The street is `address1` and `address2` on the way in, and reads back as a single `address` on the
`customerAddress` and `customerAddresses` queries. One `defaultAddress` flag replaces the old
billing and shipping pair — which address is used for what is decided at checkout.

### Update a Customer Address

```graphql
mutation UpdateCustomerAddress($input: updateCustomerAddressInput!) {
  updateCustomerAddress(input: $input) {
    customerAddress {
      id
      addressId
      firstName
      lastName
      address1
      city
      state
      postcode
    }
  }
}
```

```json
{
  "input": {
    "addressId": 1,
    "firstName": "Jane",
    "lastName": "Smith",
    "address1": "789 Pine Road",
    "city": "San Francisco",
    "state": "CA",
    "country": "US",
    "postcode": "94102"
  }
}
```

`addressId` is the numeric id, not the IRI.

### Delete a Customer Address

```graphql
mutation DeleteCustomerAddress($addressId: Int!) {
  deleteCustomerAddress(input: { addressId: $addressId }) {
    customerAddress {
      id
    }
  }
}
```

This is the one delete on the storefront that answers with the id alone — there is nothing else left
to report.

### Request a Password Reset

```graphql
mutation RequestResetCustomerPassword($email: String!) {
  requestResetCustomerPassword(input: { email: $email }) {
    customerPassword {
      id
      success
      message
    }
  }
}
```

### Reset a Password with the Emailed Token

```graphql
mutation ResetCustomerPassword($input: resetCustomerPasswordInput!) {
  resetCustomerPassword(input: $input) {
    customerPassword {
      id
      success
      message
    }
  }
}
```

```json
{
  "input": {
    "email": "john@example.com",
    "token": "reset-token-from-email",
    "password": "NewPassword123!",
    "passwordConfirmation": "NewPassword123!"
  }
}
```

### Sign Out

```graphql
mutation DeleteCurrentCustomerSession($deviceToken: String) {
  deleteCurrentCustomerSession(input: { deviceToken: $deviceToken }) {
    customerSession {
      id
      success
      message
    }
  }
}
```

`deleteAllCustomerSession` ends every session and reports how many it `revoked`;
`customerSessions` lists them, as a plain list rather than a connection.

### Delete the Account

```graphql
mutation DeleteCustomerProfile($password: String!) {
  deleteCustomerProfile(input: { password: $password }) {
    customerProfile {
      id
      email
      success
      message
    }
  }
}
```

Deleting an account needs the password, and is refused while the customer has a pending or
processing order. The mutation answers with the whole profile shape, not the id alone.

## Orders

### Get the Customer's Orders

```graphql
query CustomerOrders($first: Int, $after: String, $status: String) {
  customerOrders(first: $first, after: $after, status: $status) {
    totalCount
    pageInfo {
      hasNextPage
      endCursor
    }
    edges {
      cursor
      node {
        id
        _id
        incrementId
        status
        grandTotal
        totalItemCount
        totalQtyOrdered
        shippingMethod
        shippingTitle
        createdAt
        items {
          edges {
            node {
              id
              productId
              name
              sku
              qtyOrdered
              price
              total
            }
          }
        }
      }
    }
  }
}
```

`status` filters on `pending`, `processing`, `completed`, `canceled`, `closed` or `fraud`.

### Get an Order

```graphql
query CustomerOrder($id: ID!) {
  customerOrder(id: $id) {
    id
    _id
    incrementId
    status
    grandTotal
    subTotal
    taxAmount
    shippingAmount
    discountAmount
    couponCode
    shippingMethod
    shippingTitle
    createdAt
    payment {
      id
      method
      methodTitle
    }
    addresses {
      edges {
        node {
          id
          addressType
          firstName
          lastName
          address
          city
          state
          country
          postcode
        }
      }
    }
    items {
      edges {
        node {
          id
          _id
          productId
          name
          sku
          qtyOrdered
          qtyShipped
          qtyInvoiced
          price
          total
        }
      }
    }
    shipments {
      edges {
        node {
          id
          _id
          carrierTitle
          trackNumber
          totalQty
          createdAt
        }
      }
    }
    invoices {
      edges {
        node {
          id
          _id
          incrementId
          state
          grandTotal
          createdAt
        }
      }
    }
  }
}
```

A customer reads only their own orders — any other id is not found. `cancelCustomerOrder` and
`reorderCustomerOrder` act on one.

## Reviews

Only approved reviews are returned. A `status` filter sent by a client is ignored.

### Get a Product's Reviews

```graphql
query ProductReviews($product_id: Int, $rating: Int, $first: Int) {
  productReviews(product_id: $product_id, rating: $rating, first: $first) {
    totalCount
    pageInfo {
      hasNextPage
      endCursor
    }
    edges {
      cursor
      node {
        id
        _id
        name
        title
        rating
        comment
        attachments
        customerImageUrl
        status
        createdAt
        updatedAt
      }
    }
  }
}
```

The same reviews are reachable from a product as its `approvedReviews` connection.
`customerReviews` returns the signed-in customer's own reviews, whatever their status.

### Write a Product Review

```graphql
mutation CreateProductReview($input: createProductReviewInput!) {
  createProductReview(input: $input) {
    productReview {
      id
      _id
      name
      title
      rating
      comment
      status
      createdAt
    }
  }
}
```

```json
{
  "input": {
    "productId": 12,
    "title": "Great product",
    "rating": 5,
    "comment": "Excellent quality and fast shipping.",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

A new review starts as `pending`, so it will not appear in `productReviews` until it is approved.
`updateProductReview` and `deleteProductReview` act on the customer's own reviews.

## Wishlist

A wishlist row holds one product, so adding and removing act on rows rather than on a single
wishlist object.

### Add a Product to the Wishlist

```graphql
mutation CreateWishlist($productId: Int!) {
  createWishlist(input: { productId: $productId }) {
    wishlist {
      id
      _id
      message
      product {
        id
        name
        price
        formattedPrice
      }
      createdAt
    }
  }
}
```

`toggleWishlist(input: { productId })` adds the product if it is absent and removes it if it is
there, which is what a heart icon wants.

### Get the Wishlist

```graphql
query Wishlists($first: Int, $after: String, $sort: String, $order: String) {
  wishlists(first: $first, after: $after, sort: $sort, order: $order) {
    totalCount
    pageInfo {
      hasNextPage
      endCursor
    }
    edges {
      cursor
      node {
        id
        _id
        shared
        movedToCart
        createdAt
        product {
          id
          _id
          name
          sku
          price
          formattedPrice
          urlKey
          baseImageUrl
          isSaleable
        }
        channel {
          id
          code
        }
      }
    }
  }
}
```

`sort` is `id` or `created_at`, and `order` is `asc` or `desc`. `wishlist(id:)` reads one row.

### Remove a Product from the Wishlist

```graphql
mutation DeleteWishlist($id: ID!) {
  deleteWishlist(input: { id: $id }) {
    wishlist {
      id
      _id
      message
    }
  }
}
```

`deleteAllWishlist(input: {})` empties the wishlist and reports how many rows it removed.

### Move a Wishlist Item to the Cart

```graphql
mutation MoveToCartWishlist($wishlistItemId: Int!, $quantity: Int) {
  moveToCartWishlist(input: { wishlistItemId: $wishlistItemId, quantity: $quantity }) {
    wishlist {
      id
      message
      success
      itemsCount
      grandTotal
    }
  }
}
```

The key is `wishlist`, after the mutation's own resource suffix, even though what it returns
describes the cart.

## Store Data

### Get the Default Channel

```graphql
query DefaultChannel {
  defaultChannel {
    id
    _id
    code
    name
    description
    hostname
    theme
    timezone
    logoUrl
    faviconUrl
    rootCategoryId
    defaultLocaleId
    baseCurrencyId
    locales
    currencies
    inventorySources
    isMaintenanceOn
    maintenanceModeText
  }
}
```

`locales`, `currencies` and `inventorySources` are `Iterable` scalars. `channel(id:)` reads one
channel by IRI and `channels` lists them with their locales and currencies as connections.

### Get the Storefront Configuration

`storeConfig` returns, in one call, the settings a client needs before it can render anything —
which features are on, how prices are displayed, and what the catalog, cart and checkout allow. It
takes no arguments and answers for the current channel and locale.

```graphql
query StoreConfig {
  storeConfig {
    id
    channel
    locale
    weightUnit
    categoryView
    listingMode
    productsPerPage
    defaultSortBy
    guestCheckoutEnabled
    miniCartEnabled
    cartPageEnabled
    compareEnabled
    wishlistEnabled
    customerReviewEnabled
    guestReviewEnabled
    newsletterEnabled
    emailVerificationRequired
    estimateShippingEnabled
    minimumOrderEnabled
    minimumOrderAmount
    minimumOrderMessage
    searchMinQueryLength
    searchMaxQueryLength
    imageSearchEnabled
    socialLoginProviders
    taxCartDisplayPrices
    taxCartDisplaySubtotal
    taxCartDisplayShipping
    returnWindowDays
    returnPolicy
    gdprEnabled
    euWithdrawalEnabled
    footerCopyright
    storeInformation
  }
}
```

`socialLoginProviders`, `socialShareProviders`, `storeInformation`, `richSnippets`,
`returnAllowedFileTypes` and `returnAllowedProductTypes` are `Iterable` scalars, so they take no
subselection. There are around a hundred fields in all — select only what the screen needs.

### Get the Countries and Their States

```graphql
query Countries($first: Int) {
  countries(first: $first) {
    totalCount
    edges {
      node {
        id
        _id
        code
        name
        states {
          edges {
            node {
              id
              _id
              code
              defaultName
              translation {
                defaultName
              }
            }
          }
        }
      }
    }
  }
}
```

### Get the Available Locales

```graphql
query Locales($first: Int) {
  locales(first: $first) {
    totalCount
    edges {
      node {
        id
        _id
        code
        name
        direction
        logoUrl
      }
    }
  }
}
```

### Resolve a Storefront URL

```graphql
query UrlResolver($path: String!) {
  urlResolver(path: $path) {
    id
    path
    type
    entityId
    targetPath
    redirectType
  }
}
```

```json
{ "path": "electronics/smartphones" }
```

One call tells a headless storefront whether a path is a category, a product or a redirect, and
which row to fetch next. For a redirect, `targetPath` is where to send the shopper and
`redirectType` is the status to send.

## Error Handling

GraphQL answers with `200` and an `errors` array for most failures. The storefront key and the
bearer token are checked before the query runs, so those refusals carry an HTTP status of their own
as well.

### A Missing or Invalid Storefront Key

```json
{
  "message": "The storefront key is missing.",
  "error": "missing_key",
  "header_name": "X-STOREFRONT-KEY",
  "errors": [
    {
      "message": "The storefront key is missing.",
      "extensions": {
        "code": "UNAUTHENTICATED"
      }
    }
  ]
}
```

### An Expired Customer Token

```json
{
  "message": "The access token has expired. Refresh it to continue.",
  "error": "access_token_expired",
  "errors": [
    {
      "message": "The access token has expired. Refresh it to continue.",
      "extensions": {
        "code": "access_token_expired",
        "status": 401
      }
    }
  ]
}
```

Refresh with `refreshCustomerSession` and retry once. The codes you may see are
`access_token_expired`, `unauthenticated`, `refresh_token_invalid`, `invalid_credentials`,
`account_inactive`, `account_unverified`, `too_many_login_attempts`, `too_many_refresh_requests`
and `rate_limit_exceeded`. Login, registration, social login, refresh and the password operations
never refuse a request for a stale bearer, so a client can always sign in again.

### A Rejected Field or Business Rule

```json
{
  "errors": [
    {
      "message": "Invalid or unavailable shipping method"
    }
  ]
}
```

A rejected input, an unknown id and a refused state change all arrive this way, with `data` null for
the field that failed. See [Errors](/api/errors) for the full catalog.

## Scope Headers and Limits

Three optional headers set the scope a request is read in. `X-Channel` takes a channel code,
`X-Locale` a locale code and `X-Currency` a currency code; a locale or currency the channel does not
offer falls back to the channel's default. An **unknown `X-Channel` is now rejected with
`400 invalid_channel`** rather than ignored, which is a breaking change for any client that sent a
stale code. The `locale` and `channel` arguments on `products` and `product` do the same thing for
one query.

- `first` is capped at 50 on every list, and `first: 0` returns an empty page.
- Query complexity is capped at 400 and query depth at 20.
- A `GET` carrying a `query` parameter needs the storefront key, exactly like a `POST`. Opening the
  playground does not.
- A `429` carries `Retry-After`.

## Related Documentation

- [Authentication](/api/graphql-api/authentication)
- [Storefront API Key Management Guide](/api/storefront-api-key-management-guide)
- [Identifiers](/api/graphql-api/identifiers)
- [Pagination](/api/graphql-api/pagination)
- [GraphQL Playground](/api/graphql-api/playground)
- [Integration Guides (GraphQL)](/api/graphql-api/integrations)
- [Admin API Reference](/api/graphql-api/admin-api)
- [Best Practices](/api/graphql-api/best-practices)
