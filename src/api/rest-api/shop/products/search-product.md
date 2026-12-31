---
outline: false
examples:
  - id: search-by-keyword
    title: Search by Keyword
    description: Use `?query=` to match against product SKU and name.
    request: |
      curl -X GET "http://localhost/api/shop/products?query=hoodie&per_page=2" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK
      X-Total-Count: 3
      X-Page: 1
      X-Per-Page: 2
      X-Total-Pages: 2

      [
        {
          "id": 1,
          "sku": "COASTALBREEZEMENSHOODIE",
          "type": "simple",
          "name": "Coastal Breeze Men's Blue Zipper Hoodie",
          "price": 100,
          "...": "..."
        }
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: Missing or invalid `X-STOREFRONT-KEY`
        solution: Send a valid storefront API key.

  - id: filter-by-type
    title: Filter by Product Type
    description: Restrict to a single product type (e.g. all configurable products).
    request: |
      curl -X GET "http://localhost/api/shop/products?type=configurable&per_page=10" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK
      X-Total-Count: 4
      X-Page: 1
      X-Per-Page: 10
      X-Total-Pages: 1

      [
        { "id": 23, "sku": "NGJGAJSDGJ123123GJGJ", "type": "configurable", "name": "Luggage bags", "price": 0, "...": "..." }
      ]

  - id: filter-by-category
    title: Filter by Category
    description: Scope the listing to a single category. Pass either `category_id` (snake_case) or `categoryId` (camelCase).
    request: |
      curl -X GET "http://localhost/api/shop/products?category_id=23&per_page=2" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK
      X-Total-Count: 14
      X-Page: 1
      X-Per-Page: 2
      X-Total-Pages: 7

      [
        { "id": 279, "sku": "sofa2", "type": "simple", "name": "Imperial Velvet Comfort Sofa", "price": 4000, "...": "..." }
      ]

  - id: filter-by-price
    title: Filter by Price Range
    description: Use `?price={min},{max}` (the comma splits min from max — not a thousands separator) or `?price_from=` + `?price_to=` (separate). `?price=10,200` means min 10 / max 200. Both forms are equivalent.
    request: |
      curl -X GET "http://localhost/api/shop/products?price=10,200&per_page=2" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK
      X-Total-Count: 25
      X-Page: 1
      X-Per-Page: 2
      X-Total-Pages: 13

      [
        { "id": 1,  "sku": "COASTALBREEZEMENSHOODIE", "type": "simple", "name": "Coastal Breeze Men's Blue Zipper Hoodie", "price": 100, "...": "..." },
        { "id": 2,  "sku": "PUREWHTSNEAK2023",       "type": "simple", "name": "PureStride Men's Classic White Sneakers", "price": 189, "...": "..." }
      ]

  - id: filter-by-attribute
    title: Filter by Attribute (color / size / brand / …)
    description: |
      Pass any **filterable attribute code** as a query parameter. The value is the option ID. For multi-select, comma-separate the IDs.

      Discover the available attribute codes and their option IDs via [List Attributes and Get One by ID](/api/rest-api/shop/attributes/get-attributes) at `GET /api/shop/attributes`.
    request: |
      curl -X GET "http://localhost/api/shop/products?color=3&per_page=2" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK
      X-Total-Count: 13
      X-Page: 1
      X-Per-Page: 2
      X-Total-Pages: 7

      [
        { "id": 12, "sku": "...", "type": "simple", "name": "...", "price": 250, "...": "..." }
      ]

  - id: sort-products
    title: Sort Results
    description: |
      Use `?sort=` with a compound token like `name-asc`, `price-desc`, `created_at-desc`. Or pass `?sort=name&order=desc` for the bare-key + direction form.
    request: |
      curl -X GET "http://localhost/api/shop/products?sort=name-asc&per_page=2" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      [
        { "id": 11, "name": "A Best Shooes", "price": 1, "...": "..." },
        { "id": 13, "name": "Acme Baby Cap", "price": 25, "...": "..." }
      ]

  - id: filter-new-featured
    title: Filter New / Featured
    description: Restrict to "new" or "featured" flagged products. Combine with other filters.
    request: |
      curl -X GET "http://localhost/api/shop/products?new=1&featured=1&per_page=2" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      [
        { "id": 1,  "name": "Coastal Breeze…", "new": true, "featured": true, "price": 100, "...": "..." },
        { "id": 2,  "name": "PureStride…",     "new": true, "featured": true, "price": 189, "...": "..." }
      ]

  - id: combined-filters
    title: Combine Filters
    description: Filters are AND-combined. The example below restricts to color = 3, in category 5, sorted by price descending.
    request: |
      curl -X GET "http://localhost/api/shop/products?category_id=5&color=3&sort=price-desc&per_page=20" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK
      X-Total-Count: 6
      X-Page: 1
      X-Per-Page: 20
      X-Total-Pages: 1

      [ … ]

---

# Search Products

The list endpoint at `GET /api/shop/products` doubles as the **search & filter** endpoint. Every storefront facet — keyword search, category, price range, attribute filters, sort, "new" / "featured" — is just a query parameter. This page is the complete reference for those parameters.

The GraphQL `products` field expresses the same filters differently — a JSON `filter:` string, `sortKey` / `reverse`, and cursor pagination instead of query parameters. See [List Products with Search, Filters, Sorting and Pagination](/api/graphql-api/shop/queries/get-products) on the GraphQL side.

## Endpoint

```
GET /api/shop/products
```

Same URL as [List Products with Search, Filters, Sorting and Pagination](/api/rest-api/shop/products/get-products); the only difference is which query parameters you send.

## Reserved parameters

These names are interpreted by the search/sort/pagination layer — never as attribute filters:

| Parameter           | Type    | Default | Description                                                                                                  |
|---------------------|---------|---------|--------------------------------------------------------------------------------------------------------------|
| `query`             | string  | —       | Search term. Matches against product SKU and product name.                                                   |
| `sort`              | string  | —       | Sort token. Either compound (`name-asc`, `price-desc`) or a bare key paired with `order` (`sort=name&order=desc`). See [Sort tokens](#sort-tokens) below. |
| `order`             | string  | `asc`   | Direction when `sort` is a bare key. Ignored if `sort` already has a `-asc` / `-desc` suffix.                |
| `page`              | integer | `1`     | 1-based page number.                                                                                         |
| `per_page`          | integer | `30`    | Items per page. Max **50**.                                                                                  |
| `filter`            | string  | —       | JSON filter object — GraphQL parity. Example: `{"color":{"match":"3","match_type":"PARTIAL"}}`. Most clients prefer the simpler `?<attribute>=<id>` shorthand. |
| `type`              | string  | —       | Product type. One of `simple`, `configurable`, `bundle`, `grouped`, `virtual`, `downloadable`, `booking`.    |
| `category_id`       | integer | —       | Filter by category ID. `categoryId` (camelCase) is also accepted.                                            |
| `price`             | string  | —       | Compound price range in the exact form `{min},{max}` — the comma separates minimum from maximum, it is **not** a thousands separator. `?price=10,200` means **min 10, max 200**. Use `.` for decimals and no grouping (e.g. `?price=1000,5000.50`), never `?price=1,000`. |
| `price_from`        | number  | —       | Minimum price (inclusive). Same as the `{min}` in `price`.                                                   |
| `price_to`          | number  | —       | Maximum price (inclusive). Same as the `{max}` in `price`.                                                   |
| `new`               | boolean | —       | `1` to restrict to products with the "new" flag set.                                                         |
| `featured`          | boolean | —       | `1` to restrict to products with the "featured" flag set.                                                    |
| `locale`            | string  | —       | Locale code for names, descriptions and attribute values. Equivalent to the `X-Locale` header, which is the documented mechanism. |
| `channel`           | string  | —       | Channel code to read the catalog of. Equivalent to the `X-Channel` header, which is the documented mechanism. |

Prefer the `X-Locale`, `X-Channel` and `X-Currency` headers: they are declared on the operation, they apply across the whole storefront API, and currency has **no** query-parameter equivalent. `locale` and `channel` are accepted here as query parameters as well, and are reserved either way — an attribute whose code is `locale` or `channel` cannot be filtered by name.

## Attribute filters (anything else)

Any query parameter not listed above is treated as a filterable attribute code. Nothing needs changing when a merchant adds a new filterable attribute — the parameter works as soon as the attribute exists.

| Pattern                    | Example                            | Effect                                                                                                       |
|----------------------------|------------------------------------|--------------------------------------------------------------------------------------------------------------|
| `?<code>=<option_id>`      | `?color=3`                         | Single option ID match                                                                                       |
| `?<code>=id1,id2,…`        | `?size=4,5,6`                      | Multi-option (OR) match                                                                                      |
| `?brand=N`, `?material=N`  | `?material=12`                     | Same shape — works for any filterable attribute                                                              |
| `?filter[color]=3&filter[size]=5` | (Swagger UI form)            | API Platform's bracket-syntax form. Same semantics as the bare-key form.                                     |

To list which attributes are filterable and what their option IDs are, call [List Attributes and Get One by ID](/api/rest-api/shop/attributes/get-attributes) at `GET /api/shop/attributes` and look for `isFilterable: 1`. Each attribute's `options[]` array has the IDs.

## Sort tokens

The compound form (`<key>-<dir>`) is recommended:

| Token              | Sort by                        |
|--------------------|--------------------------------|
| `name-asc`         | Product name, A→Z              |
| `name-desc`        | Product name, Z→A              |
| `price-asc`        | Price, low→high                |
| `price-desc`       | Price, high→low                |
| `created_at-asc`   | Oldest first                   |
| `created_at-desc`  | Newest first                   |
| `updated_at-asc`   | Oldest update first            |
| `updated_at-desc`  | Most recently updated first    |
| `id-asc`           | Ascending ID (catalog order)   |
| `id-desc`          | Descending ID                  |

Alternative form: `?sort=name&order=desc`. Pick one; mixing them isn't useful.

## Combining filters

All filters are **AND-combined**. There is no OR across different filters — the only multi-value form is comma-separated values within a single attribute (`?size=4,5,6`).

```
GET /api/shop/products?
  category_id=5
  &color=3
  &size=4,5
  &price=10,200
  &new=1
  &sort=price-desc
  &per_page=24
```

## Response

`200 OK` — JSON array of card-level product objects (same shape as [List Products with Search, Filters, Sorting and Pagination](/api/rest-api/shop/products/get-products#card-level-fields)). Pagination headers always emitted.

A filter that matches nothing returns an empty array with `200 OK` and `X-Total-Count: 0`. It does not 404.

## Common pitfalls

- Sending `itemsPerPage` instead of `per_page` — the legacy API Platform name is **not accepted**.
- Filtering by an attribute that isn't flagged `isFilterable=1` — the parameter is silently ignored.
- Filtering by an attribute *code* but passing an option *label* (e.g. `?color=Red`) — values are matched against option **IDs**, not labels.
- Reading the comma in `price` as a thousands separator — it isn't. `?price=10,200` is **min 10 / max 200**, not "10200". Never group digits (`?price=1,000` is invalid); write `?price=1000,5000`.
- Combining `price` + `price_from`/`price_to` — pick one. The compound form wins if both are present.
- Assuming an unknown `sort` token errors — it does not. `?sort=bogus-desc` answers `200` with the default catalog order, so a typo looks like "sorting is broken" rather than a rejected request.

## Related Resources

- [List Products with Search, Filters, Sorting and Pagination](/api/rest-api/shop/products/get-products) — same endpoint with no filters
- [Get a Single Product by ID](/api/rest-api/shop/products/get-product) — fetch one product after the user picks a result
- [List Categories and Get One by ID](/api/rest-api/shop/categories/get-categories) — discover category IDs for `?category_id=N`
- [List Attributes and Get One by ID](/api/rest-api/shop/attributes/get-attributes) — discover filterable attribute codes
- [Pagination](/api/rest-api/introduction#pagination) — the page, per_page, and header conventions used here
