# Admin API Reference

This page is a tour of the Admin GraphQL schema. It walks each area of the back office — catalog,
inventory, customers, sales, promotions, attributes, configuration, reporting and access control —
and gives one runnable operation per job, so you can see the shape of the schema before you open the
reference page for a single endpoint.

Every operation here runs against `POST /api/admin/graphql` and is written the way the schema
declares it on v3.0.0-beta1. The per-operation pages — [Catalog](/api/graphql-api/admin/catalog/products/),
[Customers](/api/graphql-api/admin/customers/), [Sales](/api/graphql-api/admin/sales/),
[Marketing](/api/graphql-api/admin/marketing/), [Configuration](/api/graphql-api/admin/configuration/),
[Reporting](/api/graphql-api/admin/reporting/) and [Settings](/api/graphql-api/admin/settings/) —
carry the full argument lists, permissions and error cases.

## What the Admin API Covers

- The product catalog, categories, attributes and attribute families
- Per-source inventory and the inventory sources themselves
- Customer accounts, addresses, groups and reviews
- Orders, invoices, shipments, refunds and order comments
- Cart rules, catalog rules and coupons
- Store configuration, reporting and admin access control

## Authentication

Every admin request carries a bearer token. There are two kinds, and they are not interchangeable.

| | Access token | API token |
|---|---|---|
| Use it for | an app a person signs in to — web, mobile, POS, desktop | a server integration — ERP, PIM, warehouse |
| Get it from | `POST /api/admin/auth/login`, then `POST /api/admin/auth/two-factor` after a `202` | *Settings → API Tokens*, or `php artisan bagisto-api:api-token:create` |
| Lifetime | 15 minutes by default (5–60) | until its expiry date, or no expiry |
| Renew it with | a refresh token at `POST /api/admin/auth/refresh` | nothing — create a new token |

Both are ES256-signed JWTs, and neither carries a permission of its own. Permissions come from the
admin user's **role**, read on every request, so a valid token can still be refused with a `403`.

```bash
Authorization: Bearer <accessToken>
```

Over GraphQL, sign in with `createAdminApiSession` — the mutation needs no token:

```graphql
mutation CreateAdminApiSession($input: createAdminApiSessionInput!) {
  createAdminApiSession(input: $input) {
    adminApiSession {
      tokenType
      accessToken
      expiresIn
      accessTokenExpiresAt
      refreshToken
      refreshTokenExpiresAt
      session
      admin
      permissions
      twoFactorRequired
      challengeToken
      message
    }
  }
}
```

```json
{
  "input": {
    "email": "admin@example.com",
    "password": "admin123",
    "deviceName": "Warehouse sync",
    "clientType": "server"
  }
}
```

`session`, `admin` and `permissions` are `Iterable` scalars — select them as plain fields, with no
subselection. When two-factor is on, the mutation answers with every token field null,
`twoFactorRequired: true` and a single-use `challengeToken`; finish the sign-in with
`verifyTwoFactorAdminApiSession`.

[Admin Authentication](/api/graphql-api/admin/authentication) covers the whole set —
`refreshAdminApiSession`, `deleteCurrentAdminApiSession`, `deleteAllAdminApiSession`,
`deleteAdminSession`, `requestResetAdminPassword`, `resetAdminPassword`, `updateAdminAccount` and
`deleteAdminAccount` — together with session listing and the API token screens.

::: warning Session operations need a login token
`/auth/logout`, `/auth/logout-all`, `/auth/sessions` and `PUT /api/admin/account` refuse an API
token with `403 access_token_required`. They act on a browser or device session, which an API token
does not have.
:::

## Identifiers

Two id fields appear on nearly every type, and they are not the same thing:

- **`id`** is the IRI — an opaque string such as `/api/admin/catalog/products/12`. Mutation inputs
  take the IRI in `id`. Send back whatever the API gave you, verbatim.
- **`_id`** is the numeric primary key. Arguments that name a related row — `productId`, `orderId`,
  `cartRuleId` — take `_id`, not the IRI.

IRIs changed in v3.0.0-beta1: generated path segments moved from snake_case to kebab-case, so an IRI
stored from an earlier release has to be re-fetched rather than rewritten. See
[Identifiers](/api/graphql-api/identifiers).

## Products

### Create a Product

A product is created in two steps. The create mutation takes only what identifies the product —
the SKU, the attribute family and the type — because everything else depends on the family's
attributes:

```graphql
mutation CreateAdminCatalogProduct($input: createAdminCatalogProductInput!) {
  createAdminCatalogProduct(input: $input) {
    adminCatalogProduct {
      id
      _id
      sku
      type
      attributeFamilyId
    }
  }
}
```

```json
{
  "input": {
    "sku": "sku-123",
    "attributeFamilyId": 1,
    "type": "simple"
  }
}
```

`type` defaults to `simple` and accepts `simple`, `virtual`, `downloadable`, `grouped`, `bundle`,
`configurable` and `booking`. A `configurable` product must also pass `superAttributes` — a map of
attribute code to option ids, such as `{ "color": [1, 2], "size": [4, 5] }` — from which the server
generates the variants.

### Update a Product

The second step fills in the rest. Names, descriptions and other per-locale values go in
`translations`; prices, status and relationships sit at the top level:

```graphql
mutation UpdateAdminCatalogProduct($input: updateAdminCatalogProductInput!) {
  updateAdminCatalogProduct(input: $input) {
    adminCatalogProduct {
      id
      _id
      sku
      price
      formattedPrice
      status
      updatedAt
    }
  }
}
```

```json
{
  "input": {
    "id": "/api/admin/catalog/products/12",
    "price": "119.99",
    "specialPrice": "99.99",
    "specialPriceFrom": "2026-02-01",
    "specialPriceTo": "2026-02-28",
    "status": 1,
    "weight": "2.0",
    "visibleIndividually": 1,
    "urlKey": "updated-product-name",
    "translations": {
      "en": {
        "name": "Updated Product Name",
        "description": "<p>Updated description</p>",
        "shortDescription": "<p>Short description</p>"
      }
    },
    "categories": [2, 5]
  }
}
```

`translations`, `categories`, `channels`, `variants`, `bundleOptions`, `downloadableLinks`,
`downloadableSamples`, `links` and `extras` are `Iterable` scalars — pass them as JSON, with no
nested input type.

### Get the Product Catalog

```graphql
query AdminCatalogProducts($first: Int, $after: String, $status: Int) {
  adminCatalogProducts(first: $first, after: $after, status: $status) {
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
        sku
        name
        type
        status
        price
        formattedPrice
        quantity
        attributeFamilyName
        createdAt
        updatedAt
      }
    }
  }
}
```

The listing also filters on `product_id`, `sku`, `name`, `type`, `attribute_family`, `channel`,
`locale`, `price_from` and `price_to`, and sorts with `sort` and `order`. `first` is limited to
1–50.

::: tip Two product queries
`adminCatalogProducts` is the catalog grid. `adminProducts` is the lightweight picker the
create-order screens use — it takes a free-text `query` and a `categoryId`, and returns a slim shape
with `sku`, `name`, `price`, `formattedPrice`, `status`, `type`, `isSaleable` and `baseImageUrl` and
nothing else.
:::

### Get a Product

```graphql
query AdminCatalogProduct($id: ID!) {
  adminCatalogProduct(id: $id) {
    id
    _id
    sku
    name
    type
    description
    shortDescription
    weight
    status
    quantity
    price
    specialPrice
    attributeFamilyId
    attributeFamilyName
    urlKey
    inStock
    attributeValues {
      edges {
        node {
          id
          code
          adminName
          value
          locale
          channel
        }
      }
    }
    images {
      edges {
        node {
          id
          type
          url
          path
          position
        }
      }
    }
    inventories {
      edges {
        node {
          id
          inventorySourceId
          sourceCode
          qty
        }
      }
    }
    customerGroupPrices {
      edges {
        node {
          id
          _id
        }
      }
    }
    variants {
      edges {
        node {
          id
          sku
          name
          price
          quantity
        }
      }
    }
  }
}
```

`cost` is no longer returned on any product shape.

### Delete a Product

```graphql
mutation DeleteAdminCatalogProduct($id: ID!) {
  deleteAdminCatalogProduct(input: { id: $id }) {
    adminCatalogProduct {
      id
      _id
    }
  }
}
```

### Delete Products in Bulk

```graphql
mutation MassDeleteAdminCatalogProduct($indices: Iterable!) {
  massDeleteAdminCatalogProduct(input: { indices: $indices }) {
    adminCatalogProduct {
      id
      _id
    }
  }
}
```

```json
{ "indices": [1, 2, 3] }
```

`indices` holds numeric ids, not IRIs, and an empty list is an error.

### Change the Status of Products in Bulk

```graphql
mutation MassUpdateStatusAdminCatalogProduct($indices: Iterable!, $value: Int!) {
  massUpdateStatusAdminCatalogProduct(input: { indices: $indices, value: $value }) {
    adminCatalogProduct {
      id
      message
      updated
    }
  }
}
```

```json
{ "indices": [1, 2, 3], "value": 0 }
```

Status is the only field a mass update changes. Anything else is a per-product
`updateAdminCatalogProduct` call.

### Upload a Product Image

Image and video uploads do not run over GraphQL. `createAdminCatalogProductImage` exists in the
schema but always answers with *Image upload over GraphQL is not supported*, because a multipart
body cannot travel in a GraphQL variable. Upload over REST instead:

```bash
curl -X POST "https://example.com/api/admin/catalog/products/12/images" \
  -H "Authorization: Bearer <accessToken>" \
  -F "images[]=@/path/to/image.jpg"
```

Reordering and deleting are GraphQL operations:
`reorderAdminCatalogProductImage`, `updateAdminCatalogProductImage` and
`deleteAdminCatalogProductImage`.

### Delete a Product Image

```graphql
mutation DeleteAdminCatalogProductImage($id: ID!) {
  deleteAdminCatalogProductImage(input: { id: $id }) {
    adminCatalogProductImage {
      id
      _id
      message
    }
  }
}
```

The image IRI is built from its own generated segment rather than from the product path — take the
`id` the product's `images` connection returned and send it back unchanged.

## Categories

### Create a Category

```graphql
mutation CreateAdminCategory($input: createAdminCategoryInput!) {
  createAdminCategory(input: $input) {
    adminCategory {
      id
      _id
      name
      slug
      status
      position
      createdAt
    }
  }
}
```

```json
{
  "input": {
    "parentId": 1,
    "name": "New Category",
    "slug": "new-category",
    "description": "<p>Category description</p>",
    "metaTitle": "New Category",
    "metaDescription": "Meta description",
    "metaKeywords": "keywords",
    "status": 1,
    "displayMode": "products_and_description",
    "position": 1,
    "locale": "en"
  }
}
```

`logoPath` and `bannerPath` take paths to files already on disk; uploading the file itself is a REST
multipart call.

### List the Categories

```graphql
query AdminCategories($first: Int, $after: String, $parent_id: Int) {
  adminCategories(first: $first, after: $after, parent_id: $parent_id) {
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
        slug
        description
        status
        position
        parentId
        displayMode
      }
    }
  }
}
```

### Get the Category Tree

The flat listing has no `children` field. Read the hierarchy from `adminCategoryTrees`, whose
`children` is a nested `Iterable`:

```graphql
query AdminCategoryTrees($first: Int) {
  adminCategoryTrees(first: $first) {
    edges {
      node {
        id
        _id
        name
        slug
        position
        status
        parentId
        children
      }
    }
  }
}
```

### Update a Category

```graphql
mutation UpdateAdminCategory($input: updateAdminCategoryInput!) {
  updateAdminCategory(input: $input) {
    adminCategory {
      id
      _id
      name
      status
      position
      updatedAt
    }
  }
}
```

```json
{
  "input": {
    "id": "/api/admin/catalog/categories/5",
    "locale": "en",
    "en": {
      "name": "Updated Category",
      "slug": "updated-category",
      "description": "<p>Updated description</p>"
    },
    "status": 1,
    "position": 2
  }
}
```

The update takes per-locale values in a block named after the locale, and `locale` says which block
is required.

### Delete a Category

```graphql
mutation DeleteAdminCategory($id: ID!) {
  deleteAdminCategory(input: { id: $id }) {
    adminCategory {
      id
      _id
    }
  }
}
```

## Inventory

Stock is held per inventory source. There are no warehouses in the schema — an *inventory source* is
the row that used to be called one.

### List a Product's Inventories

```graphql
query AdminCatalogProductInventories($productId: Int!) {
  adminCatalogProductInventories(productId: $productId) {
    totalCount
    edges {
      node {
        id
        _id
        sourceId
        sourceCode
        sourceName
        qty
      }
    }
  }
}
```

### Update a Product's Inventories

```graphql
mutation UpdateAdminCatalogProductInventory($id: ID!, $productId: Int!, $inventories: Iterable!) {
  updateAdminCatalogProductInventory(
    input: { id: $id, productId: $productId, inventories: $inventories }
  ) {
    adminCatalogProductInventory {
      id
      _id
      sourceId
      sourceCode
      qty
    }
  }
}
```

```json
{
  "id": "/api/admin/catalog/products/12/inventories",
  "productId": 12,
  "inventories": { "1": 7 }
}
```

`inventories` maps inventory source id to quantity, and overwrites whatever that source held.

### List the Inventory Sources

```graphql
query AdminSettingsInventorySources($first: Int, $status: Int) {
  adminSettingsInventorySources(first: $first, status: $status) {
    totalCount
    edges {
      node {
        id
        _id
        code
        name
        contactName
        contactEmail
        contactNumber
        street
        city
        state
        country
        postcode
        priority
        status
      }
    }
  }
}
```

### Create an Inventory Source

```graphql
mutation CreateAdminSettingsInventorySource($input: createAdminSettingsInventorySourceInput!) {
  createAdminSettingsInventorySource(input: $input) {
    adminSettingsInventorySource {
      id
      _id
      code
      name
      createdAt
    }
  }
}
```

```json
{
  "input": {
    "code": "wh-02",
    "name": "Chicago Warehouse",
    "contactName": "Dana Reyes",
    "contactEmail": "warehouse@example.com",
    "contactNumber": "3125551234",
    "street": "456 Warehouse Ave",
    "city": "Chicago",
    "state": "IL",
    "country": "US",
    "postcode": "60601",
    "priority": 1,
    "status": 1
  }
}
```

## Customers

### List the Customers

```graphql
query AdminCustomers($first: Int, $after: String, $status: Int) {
  adminCustomers(first: $first, after: $after, status: $status) {
    totalCount
    pageInfo {
      hasNextPage
      endCursor
    }
    edges {
      node {
        id
        _id
        firstName
        lastName
        name
        email
        phone
        gender
        status
        isVerified
        isSuspended
        totalOrders
        totalAmountSpent
        totalAddresses
        group {
          _id
          code
          name
        }
        createdAt
      }
    }
  }
}
```

The listing also filters on `name`, `email`, `phone`, `customer_group_id`, `channel_id`,
`date_of_birth_from`, `date_of_birth_to`, `created_at_from` and `created_at_to`.

### Get a Customer

A customer's addresses, recent order items, notes, cart items and compare items are separate queries
rather than fields on the customer. Each takes the numeric `customerId` as its only argument and,
unlike the main listings, returns its whole set rather than a page:

```graphql
query AdminCustomer($id: ID!, $customerId: Int!) {
  adminCustomer(id: $id) {
    id
    _id
    firstName
    lastName
    email
    phone
    gender
    dateOfBirth
    status
    isVerified
    isSuspended
    createdAt
  }

  adminCustomerAddresses(customerId: $customerId) {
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
        defaultAddress
      }
    }
  }

  adminCustomerRecentOrderItems(customerId: $customerId) {
    totalCount
    edges {
      node {
        id
        _id
      }
    }
  }
}
```

`adminCustomerNotes`, `adminCustomerWishlistItems`, `adminCustomerCartItems` and
`adminCustomerCompareItems` read the rest the same way. Reviews are the exception:
`adminCustomerReviews` is a paginated listing across the whole store, narrowed to one customer with
`customer_id`.

### Create a Customer

```graphql
mutation CreateAdminCustomer($input: createAdminCustomerInput!) {
  createAdminCustomer(input: $input) {
    adminCustomer {
      id
      _id
      firstName
      email
      status
      createdAt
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
    "sendPassword": false,
    "gender": "Male",
    "dateOfBirth": "1990-05-15",
    "customerGroupId": 2,
    "channelId": 1,
    "status": 1
  }
}
```

### Update a Customer

```graphql
mutation UpdateAdminCustomer($input: updateAdminCustomerInput!) {
  updateAdminCustomer(input: $input) {
    adminCustomer {
      id
      _id
      firstName
      email
      status
      updatedAt
    }
  }
}
```

```json
{
  "input": {
    "id": "/api/admin/customers/7",
    "firstName": "Jane",
    "lastName": "Smith",
    "email": "jane@example.com",
    "gender": "Female",
    "status": 1
  }
}
```

### Delete a Customer

```graphql
mutation DeleteAdminCustomer($id: ID!) {
  deleteAdminCustomer(input: { id: $id }) {
    adminCustomer {
      id
      _id
      message
    }
  }
}
```

### Add a Customer Address

```graphql
mutation CreateAdminCustomerAddress($input: createAdminCustomerAddressInput!) {
  createAdminCustomerAddress(input: $input) {
    adminCustomerAddress {
      id
      _id
      firstName
      address
      city
      defaultAddress
    }
  }
}
```

```json
{
  "input": {
    "customerId": 7,
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "address": "123 Main St",
    "city": "New York",
    "state": "NY",
    "country": "US",
    "postcode": "10001",
    "phone": "2125551234",
    "defaultAddress": true
  }
}
```

Whether an address is used for billing or shipping is decided at checkout, not stored on the
address. `setDefaultAdminCustomerAddress` marks one address as the customer's default.

::: warning Impersonation is gone
The `createAdminCustomerImpersonate` mutation and its REST twin were removed. Customer sessions are
read and revoked under `/api/admin/customers/api-sessions` with `adminCustomerApiSessions`,
`deleteAdminCustomerApiSession` and `revokeSessionsAdminCustomer`.
:::

## Orders

### List the Orders

```graphql
query AdminOrders($first: Int, $after: String, $status: String) {
  adminOrders(first: $first, after: $after, status: $status) {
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
        statusLabel
        customerName
        customerEmail
        grandTotal
        formattedGrandTotal
        totalItemCount
        totalQtyOrdered
        channelName
        createdAt
      }
    }
  }
}
```

The listing also filters on `order_id`, `grand_total`, `grand_total_from`, `grand_total_to`,
`channel`, `customer`, `email`, `date_range`, `date_from` and `date_to`.

### Get an Order

The detail query is `adminOrderDetail`, a richer shape than the listing's `AdminOrder`. Note that it
carries `customerFirstName` and `customerLastName` rather than the listing's combined
`customerName`:

```graphql
query AdminOrderDetail($id: ID!) {
  adminOrderDetail(id: $id) {
    id
    _id
    incrementId
    status
    statusLabel
    grandTotal
    subTotal
    taxAmount
    shippingAmount
    discountAmount
    couponCode
    paymentMethod
    paymentTitle
    shippingMethod
    shippingTitle
    customerEmail
    customerFirstName
    customerLastName
    customer {
      id
      _id
      email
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
          qtyInvoiced
          qtyShipped
          qtyRefunded
          price
          total
        }
      }
    }
    shipments {
      edges {
        node {
          id
          status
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
          incrementId
          state
          grandTotal
          createdAt
        }
      }
    }
    refunds {
      edges {
        node {
          id
          _id
        }
      }
    }
    comments {
      edges {
        node {
          id
          comment
          customerNotified
          createdAt
        }
      }
    }
    createdAt
  }
}
```

### Create an Invoice

```graphql
mutation CreateAdminInvoice($orderId: Int!, $items: Iterable!) {
  createAdminInvoice(input: { orderId: $orderId, items: $items }) {
    adminInvoice {
      id
      _id
      incrementId
      state
      grandTotal
      formattedGrandTotal
      createdAt
    }
  }
}
```

```json
{ "orderId": 1, "items": { "1": 2 } }
```

`items` maps order item id to the quantity being invoiced. Pass `canCreateTransaction: true` to
record the payment at the same time.

### Create a Shipment

```graphql
mutation CreateAdminShipment($input: createAdminShipmentInput!) {
  createAdminShipment(input: $input) {
    adminShipment {
      id
      _id
      orderId
      status
      carrierTitle
      trackNumber
      totalQty
      inventorySourceName
      createdAt
    }
  }
}
```

```json
{
  "input": {
    "orderId": 1,
    "source": 1,
    "items": { "1": 2 },
    "carrierTitle": "FedEx",
    "trackNumber": "123456789"
  }
}
```

`source` is the inventory source the stock ships from.

### Create a Refund

```graphql
mutation CreateAdminRefund($input: createAdminRefundInput!) {
  createAdminRefund(input: $input) {
    adminRefund {
      id
      _id
      orderId
      state
      grandTotal
      formattedGrandTotal
      createdAt
    }
  }
}
```

```json
{
  "input": {
    "orderId": 1,
    "items": { "1": 1 },
    "shipping": 0,
    "adjustmentRefund": 0,
    "adjustmentFee": 0
  }
}
```

`previewAdminRefund` returns the same totals without creating the refund, which is what the refund
screen shows before you confirm.

### Cancel an Order

There is no mutation that sets an arbitrary order status. Status follows from what you do to the
order: invoicing and shipping advance it, and cancelling is its own mutation.

```graphql
mutation CancelAdminOrder($orderId: Int!) {
  cancelAdminOrder(input: { orderId: $orderId }) {
    adminOrder {
      id
      orderId
      incrementId
      status
      statusLabel
      success
      message
    }
  }
}
```

`reorderAdminOrder` builds a new admin cart from the order's items and answers with the new
`cartId`.

### Add an Order Comment

```graphql
mutation CreateAdminOrderComment($input: createAdminOrderCommentInput!) {
  createAdminOrderComment(input: $input) {
    adminOrderComment {
      id
      _id
      comment
      customerNotified
      createdAt
    }
  }
}
```

```json
{
  "input": {
    "orderId": 1,
    "comment": "Order is being processed",
    "customerNotified": true
  }
}
```

Read a single order's comments with `adminOrderComments(orderId:)`.

## Promotions and Coupons

Promotions are **cart rules** and **catalog rules**. A coupon is a child of a cart rule, so creating
one needs the rule it belongs to.

### List the Cart Rules

```graphql
query AdminMarketingCartRules($first: Int, $status: Int) {
  adminMarketingCartRules(first: $first, status: $status) {
    totalCount
    edges {
      node {
        id
        _id
        name
        description
        status
        couponType
        couponCode
        actionType
        discountAmount
        sortOrder
        startsFrom
        endsTill
        timesUsed
      }
    }
  }
}
```

`adminMarketingCatalogRules` is the matching query for catalog price rules.

### Create a Cart Rule

```graphql
mutation CreateAdminMarketingCartRule($input: createAdminMarketingCartRuleInput!) {
  createAdminMarketingCartRule(input: $input) {
    adminMarketingCartRule {
      id
      _id
      name
      status
      createdAt
    }
  }
}
```

```json
{
  "input": {
    "name": "Summer Sale",
    "description": "Summer discount promotion",
    "channels": [1],
    "customerGroups": [1, 2, 3],
    "couponType": 1,
    "conditionType": 1,
    "usesAttributeConditions": 1,
    "conditions": [
      {
        "rules": [
          { "attribute": "cart|base_sub_total", "operator": ">=", "value": "100" }
        ]
      }
    ],
    "actionType": "by_percent",
    "discountAmount": 10,
    "startsFrom": "2026-06-01",
    "endsTill": "2026-08-31",
    "sortOrder": 1,
    "status": 1
  }
}
```

`couponType` is `1` for a rule that applies on its own and `2` for one that needs a coupon code.
`conditionType` combines the conditions — `1` for ALL, `0` for ANY. `actionType` is `by_percent`,
`by_fixed`, `cart_fixed` or `buy_x_get_y`, the last of which also uses `discountQuantity` and
`discountStep`. `channels`, `customerGroups` and `conditions` are `Iterable` scalars, and
`conditions` is a list of groups, each holding its own `rules`.

### List a Cart Rule's Coupons

```graphql
query AdminMarketingCartRuleCoupons($cartRuleId: Int!, $first: Int) {
  adminMarketingCartRuleCoupons(cartRuleId: $cartRuleId, first: $first) {
    totalCount
    edges {
      node {
        id
        _id
        cartRuleId
        code
        type
        isPrimary
        usageLimit
        usagePerCustomer
        timesUsed
        expiredAt
      }
    }
  }
}
```

### Create a Coupon

```graphql
mutation CreateAdminMarketingCartRuleCoupon($input: createAdminMarketingCartRuleCouponInput!) {
  createAdminMarketingCartRuleCoupon(input: $input) {
    adminMarketingCartRuleCoupon {
      id
      _id
      code
      usageLimit
      createdAt
    }
  }
}
```

```json
{
  "input": {
    "cartRuleId": 4,
    "code": "SAVE20",
    "usageLimit": 100,
    "usagePerCustomer": 1,
    "expiredAt": "2026-12-31"
  }
}
```

The discount itself lives on the cart rule, not on the coupon — a coupon only carries its code and
its usage limits. `generateAdminMarketingCartRuleCoupon` mints a batch of codes for a rule whose
`useAutoGeneration` is on.

## Attributes and Attribute Families

### List the Attributes

```graphql
query AdminAttributes($first: Int, $is_filterable: Int) {
  adminAttributes(first: $first, is_filterable: $is_filterable) {
    totalCount
    edges {
      node {
        id
        _id
        code
        adminName
        type
        isRequired
        isUnique
        isFilterable
        isConfigurable
        isVisibleOnFront
        valuePerChannel
        valuePerLocale
        swatchType
        options
      }
    }
  }
}
```

`options` and `translations` are `Iterable` scalars on this shape, so they take no subselection.
Options are maintained one at a time with `createAdminAttributeOption`,
`updateAdminAttributeOption` and `deleteAdminAttributeOption`.

### Create an Attribute

```graphql
mutation CreateAdminAttribute($input: createAdminAttributeInput!) {
  createAdminAttribute(input: $input) {
    adminAttribute {
      id
      _id
      code
      adminName
      type
      createdAt
    }
  }
}
```

```json
{
  "input": {
    "code": "brand",
    "adminName": "Brand",
    "type": "select",
    "isRequired": false,
    "isFilterable": true,
    "isConfigurable": false,
    "options": [
      {
        "admin_name": "Brand A",
        "sort_order": 1,
        "translations": { "en": { "label": "Brand A" } }
      },
      {
        "admin_name": "Brand B",
        "sort_order": 2,
        "translations": { "en": { "label": "Brand B" } }
      }
    ]
  }
}
```

`code` takes lowercase letters, digits and underscores only. `type` is one of `text`, `textarea`,
`price`, `boolean`, `select`, `multiselect`, `checkbox`, `date`, `datetime`, `image` or `file`, and
`options` matters only for `select`, `multiselect` and `checkbox`. Inside the `options` Iterable the
keys are snake_case, because it is raw JSON rather than a GraphQL input type.

### List the Attribute Families

```graphql
query AdminAttributeFamilies($first: Int) {
  adminAttributeFamilies(first: $first) {
    totalCount
    edges {
      node {
        id
        _id
        code
        name
        attributeGroups
      }
    }
  }
}
```

`attributeGroups` is an `Iterable` scalar holding the groups and their attributes, so it takes no
subselection.

## Configuration

Store configuration is addressed by **slug** — the dotted path of a settings section, such as
`sales.order_settings`. Three queries read it and one mutation writes it.

### Browse the Configuration Menu

```graphql
query AdminConfigurationMenu($slug: String) {
  adminConfigurationMenu(slug: $slug) {
    id
    slug
    tree
  }
}
```

Without a slug the query returns the whole menu; with one it returns that section. `tree` is an
`Iterable`. `adminConfigurationSlugs` returns every slug as a flat list, which is the quickest way
to find the one you want.

### Get Configuration Values

```graphql
query AdminConfigurationValues($slug: String!, $channel: String, $locale: String) {
  adminConfigurationValues(slug: $slug, channel: $channel, locale: $locale) {
    id
    slug
    channel
    locale
    values
  }
}
```

```json
{ "slug": "sales.order_settings", "channel": "default", "locale": "en" }
```

### Update Configuration Values

```graphql
mutation UpdateAdminConfiguration($input: updateAdminConfigurationInput!) {
  updateAdminConfiguration(input: $input) {
    adminConfiguration {
      id
      slug
      channel
      locale
      values
      success
      message
    }
  }
}
```

```json
{
  "input": {
    "slug": "sales.order_settings",
    "values": { "sales.order_settings.reorder.admin": "1" }
  }
}
```

`values` is keyed by the full configuration code. A key that does not belong to the slug is
rejected, so the keys must sit under the section you named.

## Reporting

Four queries cover the reporting screens — `statsAdminReportingSales`,
`statsAdminReportingCustomers`, `statsAdminReportingProducts` and the headline
`statsAdminReportingOverview`. All four answer with the same envelope: `entity`, `type`, `dateRange`
and a `statistics` blob whose shape depends on `type`. `statistics` and `dateRange` are `Iterable`
scalars. Each takes `type`, `start`, `end` and `channel`, and each has a `viewStats…` twin that
returns the same report in table form (`{ columns, records }`) for the *View Details* screen.

### Get the Sales Report

```graphql
query StatsAdminReportingSales($type: String, $start: String, $end: String, $channel: String) {
  statsAdminReportingSales(type: $type, start: $start, end: $end, channel: $channel) {
    id
    entity
    type
    dateRange
    statistics
  }
}
```

```json
{ "type": "total-sales", "start": "2026-01-01", "end": "2026-12-31", "channel": "default" }
```

`type` is one of `total-sales`, `average-sales`, `total-orders`, `purchase-funnel`,
`abandoned-carts`, `refunds`, `tax-collected`, `shipping-collected`, `top-payment-methods` or
`sales-by-coupon`.

### Get the Customers Report

```graphql
query StatsAdminReportingCustomers($type: String, $start: String, $end: String) {
  statsAdminReportingCustomers(type: $type, start: $start, end: $end) {
    id
    entity
    type
    dateRange
    statistics
  }
}
```

`type` is one of `total-customers`, `customers-with-most-sales`, `customers-with-most-orders`,
`customers-with-most-reviews` or `top-customer-groups`. The `customers-traffic` type was removed.

### Get the Products Report

```graphql
query StatsAdminReportingProducts($type: String, $start: String, $end: String) {
  statsAdminReportingProducts(type: $type, start: $start, end: $end) {
    id
    entity
    type
    dateRange
    statistics
  }
}
```

`type` is one of `total-sold-quantities`, `total-products-added-to-wishlist`,
`top-selling-products-by-revenue`, `top-selling-products-by-quantity`, `products-with-most-reviews`,
`last-search-terms` or `top-search-terms`. The `products-with-most-visits` type was removed.

### Get the Dashboard Statistics

```graphql
query StatsAdminDashboard($type: String, $start: String, $end: String) {
  statsAdminDashboard(type: $type, start: $start, end: $end) {
    id
    type
    dateRange
    statistics
  }
}
```

`type` defaults to `over-all` and also accepts `today`, `stock-threshold-products`, `total-sales`,
`top-selling-products` and `top-customers`. The `total-visitors` type was removed.

The dashboard is the one shape that breaks the envelope above: it has no `entity` field, and its
`dateRange` is a plain `String` rather than an `Iterable`.

### Export a Report

Exports are REST only, because the response is a file:

```bash
curl -X GET "https://example.com/api/admin/reporting/sales/export?type=total-sales&format=xlsx" \
  -H "Authorization: Bearer <accessToken>" \
  -o sales-report.xlsx
```

`format` is `csv`, `xls` or `xlsx`, and `/reporting/customers/export` and
`/reporting/products/export` work the same way.

## Roles and Admin Users

### List the Roles

```graphql
query AdminSettingsRoles($first: Int, $name: String) {
  adminSettingsRoles(first: $first, name: $name) {
    totalCount
    edges {
      node {
        id
        _id
        name
        description
        permissionType
        permissions
      }
    }
  }
}
```

`permissionType` is `all` or `custom`, and `permissions` is an `Iterable` of ACL keys that only
matters when it is `custom`. `adminPermissions` returns the effective permission set of the token that made the request.

### Create a Role

```graphql
mutation CreateAdminSettingsRole($input: createAdminSettingsRoleInput!) {
  createAdminSettingsRole(input: $input) {
    adminSettingsRole {
      id
      _id
      name
      permissionType
    }
  }
}
```

```json
{
  "input": {
    "name": "Product Manager",
    "description": "Can manage products and categories",
    "permissionType": "custom",
    "permissions": ["catalog", "catalog.products", "catalog.categories"]
  }
}
```

### List the Admin Users

```graphql
query AdminSettingsUsers($first: Int, $name: String) {
  adminSettingsUsers(first: $first, name: $name) {
    totalCount
    edges {
      node {
        id
        _id
        name
        email
        roleId
        roleName
        status
        imageUrl
        createdAt
      }
    }
  }
}
```

### Create an Admin User

```graphql
mutation CreateAdminSettingsUser($input: createAdminSettingsUserInput!) {
  createAdminSettingsUser(input: $input) {
    adminSettingsUser {
      id
      _id
      name
      email
      roleId
      status
    }
  }
}
```

```json
{
  "input": {
    "name": "Product Manager",
    "email": "pm@example.com",
    "password": "SecurePassword123!",
    "roleId": 2,
    "status": 1
  }
}
```

## Error Handling

GraphQL answers with `200` and an `errors` array for most failures. Authentication and rate limiting
are the exception: they are refused before the query runs, so they come back with an HTTP status of
their own as well as an `errors` entry.

### An Expired or Invalid Token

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

Refresh the token at `POST /api/admin/auth/refresh` and retry the request once. The codes you may
see are `access_token_expired`, `unauthenticated`, `refresh_token_invalid`, `api_token_expired`,
`api_token_revoked`, `api_token_domain_mismatch` and `access_token_required`.

### A Missing Permission

The role, not the token, carries permissions, so a perfectly valid token can still be refused:

```json
{
  "errors": [
    {
      "message": "You do not have permission to perform this action.",
      "extensions": {
        "status": 403
      }
    }
  ]
}
```

### A Rejected Field or Business Rule

```json
{
  "errors": [
    {
      "message": "The SKU has already been taken."
    }
  ]
}
```

A rejected input, an unknown id and a refused state change all arrive this way — one entry per
problem, with `data` null for the field that failed. See [Errors](/api/errors) for the full catalog.

## Scope Headers and Limits

Three optional headers set the scope a request is read and written in. `X-Channel` takes a channel
code, `X-Locale` a locale code and `X-Currency` a currency code; a locale or currency the channel
does not offer falls back to the channel's default. An **unknown `X-Channel` is now rejected with
`400 invalid_channel`** rather than ignored, which is a breaking change for any client that sent a
stale code.

- `first` is capped at 50 on every list, and `first: 0` returns an empty page.
- Query complexity is capped at 400 and query depth at 20.
- Rate limits are per admin for logins and per token for requests, and are set under
  *Configuration → API → Admin Authentication*. A `429` carries `Retry-After`.

## Related Documentation

- [Admin Authentication](/api/graphql-api/admin/authentication)
- [Identifiers](/api/graphql-api/identifiers)
- [Pagination](/api/graphql-api/pagination)
- [GraphQL Playground](/api/graphql-api/playground)
- [Shop API Reference](/api/graphql-api/shop-api)
- [Best Practices](/api/graphql-api/best-practices)
