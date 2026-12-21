# Shop API Resources

This page is the reference for the **store-data resources** of the Shop API: the catalog and the
settings a storefront reads before it can render anything — products, categories, attributes,
attribute options, channels, currencies, locales, countries and states, the store configuration and
the active theme.

Every resource here is **read-only**. The storefront API exposes no way to create or change catalog
data; that belongs to the [Admin Catalog API](/api/rest-api/admin/catalog/products/). The operations
a shopper performs — cart, checkout, account, orders, reviews, wishlist — live under their own
sections, linked at the bottom of this page.

All examples are complete as written: send them against a running store and they work.

## Before You Start

### Getting a Storefront Key

Every Shop API endpoint requires the `X-STOREFRONT-KEY` header. Generate a key with the Artisan
command:

```bash
php artisan bagisto-api:generate-key --name="Web Storefront"
```

The command prints a `pk_storefront_…` key once, so store it immediately. Rotate or deactivate keys
with `php artisan bagisto-api:key:manage`.

### Required Headers

```
X-STOREFRONT-KEY: pk_storefront_xxxxx
Accept: application/json
```

Four optional headers scope the response. `X-Channel` selects the channel (an unknown code is refused
with `400 invalid_channel`), `X-Locale` the translation locale, and `X-Currency` the currency used
for the `formatted…` fields. See [the introduction](/api/rest-api/introduction#common-headers) for
the full table.

### Pagination

Collections return a **JSON array**, with the paging totals in the `X-Total-Count`, `X-Page`,
`X-Per-Page` and `X-Total-Pages` response headers. Page with `page` and `per_page`:

| Resource | Default `per_page` | Maximum |
|----------|--------------------|---------|
| `/api/shop/products` | 30 | 50 |
| `/api/shop/categories` | 10 | 50 |
| `/api/shop/attributes`, `/api/shop/attribute-options` | 10 | 50 |
| `/api/shop/channels`, `/api/shop/currencies`, `/api/shop/locales` | 10 | 50 |
| `/api/shop/countries`, `/api/shop/country-states` | 10 | 300 |
| `/api/shop/sections` | 50 | 100 |

The legacy `itemsPerPage` parameter is not accepted.

### Rate Limiting

Each storefront key carries its own limit — **100 requests per minute by default**, counted per
client IP so a single shopper cannot spend the budget the whole storefront shares. Successful
responses report where you stand:

- `X-RateLimit-Limit` — requests allowed per minute for this key
- `X-RateLimit-Remaining` — requests left in the current window
- `X-RateLimit-Reset` — seconds left in the current window, not a Unix timestamp

Set a key's own limit when you create it, with `--rate-limit=`.

### Key Errors

**401 — Missing Key**

```json
{
  "message": "X-STOREFRONT-KEY header is required",
  "error": "missing_key",
  "header_name": "X-STOREFRONT-KEY",
  "key_type": "shop"
}
```

**403 — Invalid Key**

Returned when the key is unknown, inactive, or used from an IP address it does not allow.

```json
{
  "message": "Invalid or inactive shop API key",
  "error": "invalid_key"
}
```

**429 — Rate Limit Exceeded**

Also carries a `Retry-After` header with the same number of seconds.

```json
{
  "message": "Rate limit exceeded",
  "error": "rate_limit_exceeded",
  "retry_after": 35
}
```

## Products

The Product resource is the store catalog as a shopper sees it. A product is returned only when the
storefront would show it: in the current channel, enabled, and visible individually.

### List Products

Search, filter, sort and page the catalog.

**Endpoint:**
```
GET /api/shop/products
```

**Query parameters:**

| Parameter | Description |
|-----------|-------------|
| `query` | Search term; matches SKU or product name |
| `sort` | `name-asc`, `name-desc`, `price-asc`, `price-desc`, `created_at-desc`, `created_at-asc`, `updated_at-desc`, `updated_at-asc`, `id-asc`, `id-desc` |
| `order` | `asc` or `desc`, when `sort` is a bare key such as `sort=name` |
| `page`, `per_page` | Paging; `per_page` defaults to 30 and caps at 50 |
| `type` | `simple`, `configurable`, `virtual`, `downloadable`, `bundle`, `grouped`, `booking` |
| `category_id` | Only products in this category |
| `price`, `price_from`, `price_to` | Price range — `price=10,200`, or the two bounds separately |
| `new`, `featured` | Only products carrying the flag |
| `filter[<code>]` | Attribute filter by attribute code and option id, e.g. `filter[color]=3`; comma-separate ids for multi-select |

Any query parameter outside that reserved set is treated as a filterable attribute, so a new
attribute works without a schema change.

::: code-group

```bash [cURL]
curl -X GET "https://your-domain.com/api/shop/products?page=1&per_page=10&sort=name-asc" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx"
```

```javascript [Node.js]
const params = new URLSearchParams({ page: 1, per_page: 10, sort: 'name-asc' });

const response = await fetch(`https://your-domain.com/api/shop/products?${params}`, {
  headers: {
    'Accept': 'application/json',
    'X-STOREFRONT-KEY': 'pk_storefront_xxxxx'
  }
});

const products = await response.json();
console.log(products, response.headers.get('X-Total-Count'));
```

```python [Python]
import requests

response = requests.get(
    'https://your-domain.com/api/shop/products',
    params={'page': 1, 'per_page': 10, 'sort': 'name-asc'},
    headers={
        'Accept': 'application/json',
        'X-STOREFRONT-KEY': 'pk_storefront_xxxxx'
    }
)

products = response.json()
print(products, response.headers['X-Total-Count'])
```

```php [PHP]
<?php
$client = new GuzzleHttp\Client();

$response = $client->request('GET', 'https://your-domain.com/api/shop/products', [
    'query' => [
        'page'     => 1,
        'per_page' => 10,
        'sort'     => 'name-asc',
    ],
    'headers' => [
        'Accept'           => 'application/json',
        'X-STOREFRONT-KEY' => 'pk_storefront_xxxxx',
    ],
]);

$products = json_decode($response->getBody(), true);
print_r($products);
```

:::

**Response (200 OK):**

A JSON array of product summaries — enough to draw a listing card without a second call.

```json
[
  {
    "id": 1,
    "sku": "COASTALBREEZEMENSHOODIE",
    "type": "simple",
    "bookingType": null,
    "name": "Coastal Breeze Men's Blue Zipper Hoodie",
    "urlKey": "coastal-breeze-mens-blue-zipper-hoodie",
    "status": true,
    "shortDescription": "Stay warm and stylish with the Coastal Breeze Men's Blue Zipper Hoodie.",
    "price": 100,
    "specialPrice": null,
    "new": true,
    "featured": true,
    "minimumPrice": 100,
    "maximumPrice": 100,
    "formattedPrice": "$100.00",
    "formattedSpecialPrice": null,
    "formattedMinimumPrice": "$100.00",
    "formattedMaximumPrice": "$100.00",
    "isInWishlist": 0,
    "isInCompare": 0,
    "baseImageUrl": "http://localhost:8000/storage/product/1/zKcWZTLDjcawJmaNg8g1cpARqwVONgEKEflabstT.webp"
  }
]
```

Response headers carry the totals:

```
X-Total-Count: 137
X-Page: 1
X-Per-Page: 10
X-Total-Pages: 14
```

### Get a Product

Returns one product with every relation embedded inline — categories, channels, images, videos,
variants, bundle, grouped and downloadable options, customizable options, and the related, up-sell and
cross-sell products. No follow-up call is needed to render a product page.

**Endpoint:**
```
GET /api/shop/products/{id}
```

| Parameter | In | Description |
|-----------|-----|-------------|
| `id` | path | Product ID |

::: code-group

```bash [cURL]
curl -X GET "https://your-domain.com/api/shop/products/1" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx"
```

```javascript [Node.js]
const productId = 1;

const response = await fetch(`https://your-domain.com/api/shop/products/${productId}`, {
  headers: {
    'Accept': 'application/json',
    'X-STOREFRONT-KEY': 'pk_storefront_xxxxx'
  }
});

const product = await response.json();
console.log(product);
```

```python [Python]
import requests

BASE_URL = 'https://your-domain.com/api/shop'
product_id = 1

response = requests.get(
    f'{BASE_URL}/products/{product_id}',
    headers={
        'Accept': 'application/json',
        'X-STOREFRONT-KEY': 'pk_storefront_xxxxx'
    }
)

product = response.json()
print(product)
```

:::

**Response (200 OK):**

```json
{
  "id": 1,
  "sku": "COASTALBREEZEMENSHOODIE",
  "type": "simple",
  "name": "Coastal Breeze Men's Blue Zipper Hoodie",
  "urlKey": "coastal-breeze-mens-blue-zipper-hoodie",
  "status": true,
  "description": "The Coastal Breeze Men's Blue Zipper Hoodie is your reliable companion for staying warm, comfortable, and stylish.",
  "shortDescription": "Stay warm and stylish with the Coastal Breeze Men's Blue Zipper Hoodie.",
  "price": 100,
  "specialPrice": null,
  "new": true,
  "featured": true,
  "minimumPrice": 100,
  "maximumPrice": 100,
  "formattedPrice": "$100.00",
  "formattedSpecialPrice": null,
  "formattedMinimumPrice": "$100.00",
  "formattedMaximumPrice": "$100.00",
  "baseImageUrl": "http://localhost:8000/storage/product/1/zKcWZTLDjcawJmaNg8g1cpARqwVONgEKEflabstT.webp",
  "createdAt": "2024-04-16T21:44:20+05:30",
  "updatedAt": "2026-04-08T17:23:40+05:30",
  "isSaleable": true,
  "isInWishlist": 0,
  "isInCompare": 0,
  "categories": [{ "id": 24, "slug": "men", "name": "Men" }],
  "channels": ["/api/shop/channels/1"],
  "images": [
    {
      "id": 967,
      "type": "images",
      "path": "product/1/zKcWZTLDjcawJmaNg8g1cpARqwVONgEKEflabstT.webp",
      "productId": 1,
      "position": 1,
      "publicPath": "http://localhost:8000/storage/product/1/zKcWZTLDjcawJmaNg8g1cpARqwVONgEKEflabstT.webp"
    }
  ],
  "videos": [],
  "superAttributes": [],
  "variants": [],
  "bundleOptions": [],
  "groupedProducts": [],
  "downloadableLinks": [],
  "downloadableSamples": [],
  "customizableOptions": [],
  "relatedProducts": [],
  "upSells": [],
  "crossSells": []
}
```

`404` means the product does not exist, or the storefront would not show it in this channel.

::: warning The internal `cost` field is no longer returned
The purchase cost was removed from every storefront product payload — it is merchant data, not
shopper data. Read it from the Admin API if an integration needs it.
:::

A product's sub-resources can also be read on their own, which is cheaper than the full detail call
when you need only one of them: `GET /api/shop/products/{product_id}/images`,
`/api/shop/products/{product_id}/variants`, `/api/shop/products/{product_id}/reviews`,
`/api/shop/products/{product_id}/customer-group-prices` and the rest. See
[Product Sub-resources](/api/rest-api/shop/products/product-subresources).

### Writing to the Catalog

There is no storefront write operation for products, categories or attributes — the Shop API declares
`GET` only on all three. Catalog writes are Admin API operations:

| Operation | Endpoint | Page |
|-----------|----------|------|
| Create a product | `POST /api/admin/catalog/products` | [Create a Product](/api/rest-api/admin/catalog/products/create) |
| Update a product | `PUT /api/admin/catalog/products/{id}` | [Update a Product](/api/rest-api/admin/catalog/products/update) |
| Delete a product | `DELETE /api/admin/catalog/products/{id}` | [Delete a Product](/api/rest-api/admin/catalog/products/delete) |
| Create a category | `POST /api/admin/catalog/categories` | [Create a Category](/api/rest-api/admin/catalog/categories/categories-create) |
| Update a category | `PUT /api/admin/catalog/categories/{id}` | [Update a Category](/api/rest-api/admin/catalog/categories/categories-update) |

They authenticate with an admin access token or an API token, never with a storefront key.

## Categories

The Category resource organizes the catalog. Disabled categories are never returned.

### List Categories

Returns a flat list of active categories. Each item embeds its `translation`, its direct `children`
as IRIs, and its `filterableAttributes`.

**Endpoint:**
```
GET /api/shop/categories
```

| Parameter | In | Description |
|-----------|-----|-------------|
| `parent_id` | query | Only the direct children of this category. `parentId` is accepted as an alias |
| `page`, `per_page` | query | Paging; `per_page` defaults to 10 and caps at 50 |

**Request:**
```bash
curl -X GET "https://your-domain.com/api/shop/categories?parent_id=1" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx"
```

**Response (200 OK):**
```json
[
  {
    "id": 24,
    "position": 1,
    "status": 1,
    "displayMode": "products_and_description",
    "_lft": 27,
    "_rgt": 32,
    "createdAt": "2026-05-21T12:53:40+05:30",
    "updatedAt": "2026-05-21T12:53:40+05:30",
    "url": "",
    "filterableAttributes": [],
    "translations": [],
    "children": ["/api/shop/categories/25", "/api/shop/categories/26"]
  }
]
```

The localized name and slug come from the category's translation: `translation` is the one for the
current locale (set it with `X-Locale`), and `translations` lists the others. `children` holds IRIs —
`GET` one to read that child, or use the tree endpoint below to fetch the whole branch at once.

### Get a Category

**Endpoint:**
```
GET /api/shop/categories/{id}
```

**Request:**
```bash
curl -X GET "https://your-domain.com/api/shop/categories/24" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx"
```

The response is a single category object, shaped exactly like one element of the list above. `404`
means it does not exist or is not active.

### Get the Category Tree

Returns the categories already nested, which is what a navigation menu needs.

**Endpoint:**
```
GET /api/shop/categories/tree
```

| Parameter | In | Description |
|-----------|-----|-------------|
| `parentId` | query | Return the children of this category; omit for the root categories |
| `depth` | query | Maximum nesting depth, 4 by default |

**Request:**
```bash
curl -X GET "https://your-domain.com/api/shop/categories/tree?depth=2" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx"
```

**Response (200 OK):**
```json
[
  {
    "id": 24,
    "position": 1,
    "status": 1,
    "displayMode": "products_and_description",
    "url": "",
    "children": [
      {
        "id": 25,
        "position": 1,
        "status": 1,
        "displayMode": "products_and_description",
        "url": "",
        "children": []
      },
      {
        "id": 26,
        "position": 2,
        "status": 1,
        "displayMode": "products_and_description",
        "url": "",
        "children": []
      }
    ]
  }
]
```

Here `children` holds nested category objects rather than the IRIs the flat list returns.

### List a Category's Filterable Attributes

Returns the attributes a category's listing page can filter on, with their options and the price
range of its products in the requested currency — everything a filter sidebar needs in one call.

**Endpoint:**
```
GET /api/shop/categories/attributes
```

| Parameter | In | Description |
|-----------|-----|-------------|
| `category_id` | query | Category ID. `404` when the category does not exist |
| `category_slug` | query | Category slug, used when `category_id` is not sent |

With neither, every attribute marked filterable is returned.

**Request:**
```bash
curl -X GET "https://your-domain.com/api/shop/categories/attributes?category_id=24" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx" \
  -H "X-Currency: USD"
```

**Response (200 OK):**
```json
[
  {
    "id": 23,
    "code": "color",
    "adminName": "Color",
    "type": "select",
    "isFilterable": true,
    "swatchType": "color",
    "minPrice": 0,
    "maxPrice": 120,
    "options": [
      { "id": 1, "adminName": "Red", "sortOrder": 1, "swatchValue": "#ff0000" }
    ]
  }
]
```

Feed each option's `id` back as `filter[color]=1` on `GET /api/shop/products`.

## Attributes

The Attribute resource describes the product characteristics a store keeps — what can be filtered on,
compared, or shown on a product page.

### List Attributes

**Endpoint:**
```
GET /api/shop/attributes
```

**Request:**
```bash
curl -X GET "https://your-domain.com/api/shop/attributes?page=1&per_page=20" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx"
```

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "code": "sku",
    "adminName": "SKU",
    "type": "text",
    "position": 1,
    "isRequired": 1,
    "isUnique": 1,
    "isFilterable": 0,
    "isComparable": 0,
    "isConfigurable": 0,
    "isUserDefined": 0,
    "isVisibleOnFront": 0,
    "valuePerLocale": 0,
    "valuePerChannel": 0,
    "enableWysiwyg": 0,
    "createdAt": "2024-04-16T21:44:17+05:30",
    "updatedAt": "2024-04-16T21:44:17+05:30",
    "columnName": "text_value",
    "validations": "{ required: true }",
    "options": [],
    "translation": { "id": 1, "attributeId": 1, "locale": "en", "name": "SKU" },
    "translations": ["/api/shop/attribute-translations/1"]
  }
]
```

A select or multiselect attribute carries its selectable values inline in `options`. `translation`
is the current-locale label; `translations` are IRIs you can dereference for the other locales, or
read as a collection from `GET /api/shop/attribute-translations`.

### Get an Attribute

**Endpoint:**
```
GET /api/shop/attributes/{id}
```

**Request:**
```bash
curl -X GET "https://your-domain.com/api/shop/attributes/1" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx"
```

The response is a single attribute object with the same fields as a list element, `options` included.

## Attribute Options

The AttributeOption resource holds the selectable values of a select, multiselect or swatch
attribute.

### List Attribute Options

The collection is flat and cannot be narrowed to one attribute. When you need just one attribute's
values, read them from the attribute's own inline `options` — see
[Attributes](/api/rest-api/shop/attributes/get-attributes) — or from
`GET /api/shop/categories/attributes` when you are building a filter sidebar.

**Endpoint:**
```
GET /api/shop/attribute-options
```

**Request:**
```bash
curl -X GET "https://your-domain.com/api/shop/attribute-options?per_page=50" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx"
```

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "adminName": "Red",
    "sortOrder": 0,
    "translation": { "id": 1, "attributeOptionId": 1, "locale": "en", "label": "Red" },
    "translations": [
      { "id": 86, "attributeOptionId": 1, "locale": "de", "label": "" },
      { "id": 1, "attributeOptionId": 1, "locale": "en", "label": "Red" }
    ]
  }
]
```

### Get an Attribute Option

**Endpoint:**
```
GET /api/shop/attribute-options/{id}
```

## Channels

A channel is one storefront: its theme, its hostname, its SEO defaults, and the locales and
currencies it offers. Read it to discover which values `X-Channel`, `X-Locale` and `X-Currency`
accept.

### List Channels

**Endpoint:**
```
GET /api/shop/channels
```

**Request:**
```bash
curl -X GET "https://your-domain.com/api/shop/channels" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx"
```

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "code": "default",
    "timezone": null,
    "theme": "default",
    "hostname": "https://api-demo.bagisto.com",
    "logo": null,
    "favicon": null,
    "homeSeo": {
      "meta_title": "Demo store",
      "meta_keywords": "Demo store meta keyword",
      "meta_description": "Demo store meta description"
    },
    "isMaintenanceOn": 0,
    "createdAt": null,
    "updatedAt": "2026-04-08T17:23:40+05:30",
    "logoUrl": null,
    "faviconUrl": null,
    "locales": ["/api/shop/locales/1", "/api/shop/locales/10"],
    "currencies": ["/api/shop/currencies/1"],
    "defaultLocale": "/api/shop/locales/1",
    "baseCurrency": "/api/shop/currencies/1",
    "translation": "/api/shop/channel-translations/1",
    "translations": ["/api/shop/channel-translations/1", "/api/shop/channel-translations/5"]
  }
]
```

`code` is the value to send in `X-Channel`. The locale and currency references are IRIs — dereference
them, or read the full lists from `/api/shop/locales` and `/api/shop/currencies`.

::: warning `allowedIps` is no longer returned
A channel's IP allowlist was removed from the storefront payload; it is infrastructure
configuration, not something a storefront needs.
:::

### Get a Channel

**Endpoint:**
```
GET /api/shop/channels/{id}
```

## Currencies

### List Currencies

Every currency the store keeps, with the formatting rules a client needs to render an amount itself.

**Endpoint:**
```
GET /api/shop/currencies
```

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "code": "USD",
    "name": "US Dollar",
    "symbol": "$",
    "decimal": 2,
    "groupSeparator": ",",
    "decimalSeparator": "."
  }
]
```

`code` is the value to send in `X-Currency`. A single currency is `GET /api/shop/currencies/{id}`.

## Locales

### List Locales

Every active store locale, with its reading direction and flag.

**Endpoint:**
```
GET /api/shop/locales
```

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "code": "en",
    "name": "English",
    "direction": "ltr",
    "logoPath": "locales/en.png",
    "createdAt": null,
    "updatedAt": null,
    "logoUrl": "http://localhost:8000/storage/locales/en.png"
  }
]
```

`code` is the value to send in `X-Locale`, and `direction` tells a client whether to lay the page out
right-to-left. A single locale is `GET /api/shop/locales/{id}`.

## Countries and States

Address forms need both: the countries, and the states of whichever country the shopper picks.

### List Countries

Each country embeds its `states` and its per-locale `translations`. `per_page` accepts up to 300, so
the whole world fits in one request.

**Endpoint:**
```
GET /api/shop/countries
```

**Request:**
```bash
curl -X GET "https://your-domain.com/api/shop/countries?per_page=300" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx"
```

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "code": "AF",
    "name": "Afghanistan",
    "states": [],
    "translations": [
      { "id": 1, "countryId": 1, "locale": "ar", "name": "أفغانستان" },
      { "id": 256, "countryId": 1, "locale": "es", "name": "Afganistán" }
    ]
  }
]
```

### Get a Country

**Endpoint:**
```
GET /api/shop/countries/{id}
```

### List the States of a Country

**Endpoint:**
```
GET /api/shop/countries/{country_id}/states
```

**Request:**
```bash
curl -X GET "https://your-domain.com/api/shop/countries/244/states" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx"
```

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "countryId": 244,
    "countryCode": "US",
    "code": "AL",
    "defaultName": "Alabama",
    "translations": [
      "/api/shop/country-state-translations/1",
      "/api/shop/country-state-translations/569"
    ]
  }
]
```

`defaultName` is the untranslated name. The entries in `translations` are the IRIs of the state's
per-locale names, but the Shop API declares no item operation for them: send `X-Locale` and read
`defaultName`, or take the localized names from the country, whose `translations` come back expanded.

### List Every State

The same states across all countries, for a client that caches the whole set.

**Endpoint:**
```
GET /api/shop/country-states
```

A single state is `GET /api/shop/country-states/{id}`, or
`GET /api/shop/countries/{country_id}/states/{id}` within its country.

## Store Configuration and Theme

### Get the Store Configuration

The settings a storefront needs before the shopper has done anything: whether guest checkout is on,
the minimum order amount, review and wishlist rules, which social login providers are configured, how
prices display. Only non-secret settings are returned.

**Endpoint:**
```
GET /api/shop/store-config
```

**Request:**
```bash
curl -X GET "https://your-domain.com/api/shop/store-config" \
  -H "Accept: application/json" \
  -H "X-STOREFRONT-KEY: pk_storefront_xxxxx" \
  -H "X-Channel: default"
```

**Response (200 OK):**
```json
[
  {
    "id": "default",
    "channel": "default",
    "locale": "en",
    "guestCheckoutEnabled": true,
    "cartCrossSellEnabled": true,
    "estimateShippingEnabled": true,
    "reorderEnabled": true,
    "minimumOrderEnabled": true,
    "minimumOrderAmount": 25,
    "minimumOrderMessage": "The minimum order amount is 25.",
    "customerReviewEnabled": true,
    "guestReviewEnabled": false,
    "compareEnabled": true,
    "wishlistEnabled": true,
    "buyNowEnabled": true,
    "imageSearchEnabled": true,
    "cartSummary": "display_number_of_items_in_cart",
    "relatedProductsLimit": 4,
    "upSellProductsLimit": 4,
    "crossSellProductsLimit": 4,
    "loginRedirectTo": "home"
  }
]
```

Send `X-Channel` and `X-Locale` to read another channel's or locale's settings.

### Get the Active Theme

Returns the theme the current channel's storefront is drawn with, and the section types it can hold.
The sections themselves are read from `GET /api/shop/sections`, which is already scoped to this
theme.

**Endpoint:**
```
GET /api/shop/theme
```

**Response (200 OK):**
```json
[
  {
    "code": "default",
    "name": "Default",
    "sectionTypes": [
      "image_carousel",
      "product_carousel",
      "category_carousel",
      "footer_links",
      "static_content",
      "services_content"
    ]
  }
]
```

Each value in `sectionTypes` is accepted as `?type=` on `GET /api/shop/sections`.

## Error Handling

Branch on the HTTP status, not on the message text — messages are localized and may change.

| Status | Meaning | What to do |
|--------|---------|------------|
| `400` | Bad request, including an unknown `X-Channel` (`invalid_channel`) | Fix the request |
| `401` | `missing_key`, or a missing or expired bearer token on a scoped route | Send the key, or renew the token |
| `403` | `invalid_key` — unknown, inactive, or blocked by IP | Check the key |
| `404` | The resource does not exist, or the storefront would not show it | Verify the id and the channel |
| `429` | `rate_limit_exceeded` | Wait out `Retry-After` |

A `4xx` body carries the reason in `detail`, falling back to `message`:

```json
{
  "detail": "Not Found",
  "status": 404
}
```

The full table is on [Status Codes](/api/errors).

## Related Resources

- [REST API Introduction](/api/rest-api/introduction) — base URLs, headers, pagination and IRIs
- [Products](/api/rest-api/shop/products/) — the catalog menu, including search and sub-resources
- [Cart & Checkout](/api/rest-api/shop/cart/) — cart, coupons, addresses and order placement
- [Customer Management](/api/rest-api/shop/customers/) — registration, profiles and addresses
- [Best Practices](/api/rest-api/best-practices) — conventions to follow across the REST API
