---
outline: false
examples:
  - id: list-category-filterable-attributes
    title: List the Filterable Attributes of a Category
    description: Retrieve the facets of one category's filter panel, with their options and the price range of the category's products.
    request: |
      curl -X GET "http://localhost/api/shop/categories/attributes?category_id=2" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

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
            {
              "id": 1,
              "adminName": "Red",
              "sortOrder": 1,
              "swatchValue": "#ff0000"
            }
          ]
        }
      ]
    commonErrors:
      - error: 404 Not Found
        cause: category_id names a category that does not exist
        solution: Discover ids with GET /api/shop/categories, which lists active categories only.
      - error: 401 Unauthorized
        cause: missing_key — the X-STOREFRONT-KEY header was not sent
        solution: Send a valid storefront API key for this channel.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.

  - id: list-store-wide-filterable-attributes
    title: List Every Filterable Attribute
    description: Called without a category, the endpoint returns every attribute flagged filterable, with the price range of the whole catalogue.
    request: |
      curl -X GET "http://localhost/api/shop/categories/attributes" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "X-Currency: EUR"
    response: |
      HTTP/1.1 200 OK

      [
        {
          "id": 11,
          "code": "price",
          "adminName": "Price",
          "type": "price",
          "isFilterable": true,
          "minPrice": 0,
          "maxPrice": 299.99,
          "options": []
        },
        {
          "id": 23,
          "code": "color",
          "adminName": "Color",
          "type": "select",
          "isFilterable": true,
          "swatchType": "color",
          "minPrice": 0,
          "maxPrice": 299.99,
          "options": [
            {
              "id": 1,
              "adminName": "Red",
              "sortOrder": 1,
              "swatchValue": "#ff0000"
            }
          ]
        }
      ]
    commonErrors:
      - error: Empty array
        cause: No attribute is flagged filterable, or the named category has no filterable attributes configured
        solution: This is a normal empty state — render the listing without a facet sidebar.

---

# List the Filterable Attributes of a Category

Returns the facets of a category's filter panel — the attributes a shopper can narrow that
category's product listing by, each with its options, plus the price range of the category's products
for a price slider.

The same set is already inlined on every category as `filterableAttributes`, so this endpoint exists
for the client that **already knows the category** and wants the facets on their own: a filter
sidebar that refreshes without re-reading the category, or a listing page that was reached by slug.
The field meanings and how to turn a facet into a product-listing parameter are documented once, on
[List Categories and Get One by ID](/api/rest-api/shop/categories/get-categories#category-attribute-filters).

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/categories/attributes` | GET |

## Query Parameters

The category is **not** in the path. It is named by one of two query parameters, and the endpoint
answers without one.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `category_id` | integer | No | Id of the category whose facets to return. Takes precedence over `category_slug`. An unknown id answers `404`. |
| `category_slug` | string | No | Slug of the category, read only when `category_id` is absent or empty. |

Both are accepted in camelCase as well — `categoryId` and `categorySlug` — because the provider reads
either spelling from the query string. Neither may be sent in the body: only the query string is read.

Three behaviours are worth knowing before a client relies on them:

- **With neither parameter**, every attribute flagged filterable in the admin panel is returned, and
  the price range covers the whole catalogue.
- **With an unknown `category_id`**, the call answers `404` with `Category not found`.
- **With an unknown `category_slug`**, there is no `404`. The slug resolves to nothing and the
  endpoint falls back to the store-wide list, which looks like a successful answer for the wrong
  category. A client that works from slugs should confirm the category exists —
  `GET /api/shop/categories` carries each category's slug inside `translation` — rather than trusting
  a `200` here.

Pagination is disabled on the operation, so the whole set comes back in one plain array and there are
no pagination headers.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Accept` | No | `application/json` |
| `X-Locale` | No | Picks the language of the attribute and option labels in the inline `translation` blocks. |
| `X-Channel` | No | Channel code, which decides the locales and currencies the next two headers are checked against. |
| `X-Currency` | No | **Converts `minPrice` and `maxPrice`.** Defaults to the channel's base currency. |
| `Authorization` | No | Customer Bearer token. Optional, and it changes only the price range: prices are read for the signed-in customer's group, or for the guest group when no token is sent. |

## Response Fields

Each entry is the attribute's **full record**, exactly as
[List Attributes and Get One by ID](/api/rest-api/shop/attributes/get-attributes) returns it, with two
fields added and its options and translations inline. Null values are kept rather than dropped on this
endpoint, so every declared key is present on every row.

The example above is the operation's own, which shows the facet-relevant subset. The fields a filter
UI needs:

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Attribute id. |
| `code` | string | **The query-parameter name to send to the product listing**, e.g. `color`. |
| `adminName` | string | Back-office label. Show the inline `translation.name` to shoppers instead. |
| `type` | string | `select`, `multiselect`, `price`, `boolean`, and so on — decides whether the facet renders as checkboxes, a slider or a toggle. |
| `isFilterable` | boolean | Whether the attribute is flagged filterable store-wide. See *Which Attributes Appear*: a category's own facets are chosen separately, so this can be `false` on a row a category returns. |
| `swatchType` | string | For a swatch attribute, the kind of swatch — `color`, `image`, `text`. |
| `minPrice` | number | Lowest product price in scope, in the requested currency. |
| `maxPrice` | number | Highest product price in scope, in the requested currency. |
| `options` | array | The selectable values, each with `id`, `adminName`, `sortOrder`, `swatchValue` and its own inline `translation`. Empty for `price` and other non-option types. |
| `options[].id` | integer | **The value to send when filtering** — filters match option ids, never labels. |

### The Price Range

`minPrice` and `maxPrice` describe the **products**, not the attribute, so the same pair repeats on
every row of the answer. They are the lowest and highest indexed product price in scope — the named
category, or the whole catalogue when no category was given — read for the caller's customer group and
converted into the requested currency. Both are `0` when nothing in scope has an indexed price.

Read them from the first row and use them as the bounds of a price slider; there is no need to look at
the `price` attribute's own entry for them.

## Which Attributes Appear

The two modes do not use the same rule, which is the one thing a client is likely to get wrong:

| Called | Attributes returned |
|--------|---------------------|
| With a category | The facets configured **for that category** in the admin panel. This is a per-category selection, so a category may show fewer attributes than the store flags filterable — or an attribute whose own `isFilterable` is off. |
| Without a category | Every attribute whose `is_filterable` flag is on. |

In both modes the rows are ordered by attribute id ascending, and the array is empty when nothing is
configured — an empty facet sidebar, not an error.

## Related Resources

- [List Categories and Get One by ID](/api/rest-api/shop/categories/get-categories#category-attribute-filters) — the same attribute set inlined on the category, and the full field reference
- [List Products with Search, Filters, Sorting and Pagination](/api/rest-api/shop/products/get-products) — where the facet `code` and option `id` are sent as parameters
- [Search Products](/api/rest-api/shop/products/search-product) — the full filter parameter reference
- [List the Filterable Attributes of a Category](/api/graphql-api/shop/queries/get-category-attribute-filters) — the same operation over GraphQL, with cursor pagination
- [Categories](/api/rest-api/shop/categories/) — the menu overview
