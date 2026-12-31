---
outline: false
examples:
  - id: list-compare-attributes
    title: List the Comparable Attributes
    description: Retrieve the attributes a comparison table is built from, in the requested locale. Takes the storefront key only.
    request: |
      curl -X GET "http://localhost/api/shop/compare-attributes" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      [
        {
          "id": 23,
          "code": "color",
          "adminName": "Color",
          "name": "Color",
          "type": "select"
        },
        {
          "id": 24,
          "code": "size",
          "adminName": "Size",
          "name": "Size",
          "type": "select"
        }
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: missing_key — the X-STOREFRONT-KEY header was not sent
        solution: Send a valid storefront API key for this channel.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.
      - error: Empty array
        cause: No attribute is flagged comparable in the admin panel
        solution: This is a normal empty state, not an error — fall back to a table with no attribute rows.

---

# List the Comparable Attributes

Returns the attributes a comparison table is built from — the **rows** of the storefront compare
page, where [List Compare Items](/api/rest-api/shop/compare/list) returns its columns. The list is
the same for every shopper, so a client can read it once and keep it.

Each entry names an attribute and nothing more: there are no values here. Read each value from the
field of the same `code` on the compared products themselves.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/compare-attributes` | GET |

## Authentication

The storefront key alone. Unlike the comparison list itself, this endpoint reads nothing belonging to
a customer, so no Bearer token is needed — a guest building a comparison table gets the same rows. See
the [Authentication](/api/rest-api/authentication) page.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Accept` | No | `application/json` |
| `X-Locale` | No | Picks the language of `name`. It must be one of the channel's locales; anything else falls back to the channel's default locale. |
| `X-Channel` | No | Channel code, which decides the set of locales `X-Locale` is checked against. |

The operation takes no path or query parameters. Pagination is disabled on it, so the whole set comes
back in one answer and there are no pagination headers.

## Response Fields

A plain JSON array, one object per comparable attribute.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Attribute id. The same id [List Attributes and Get One by ID](/api/rest-api/shop/attributes/get-attributes) uses, so the full record — including its options — can be read from there when a row needs more than a label. |
| `code` | string | The attribute code. **This is also the product field that holds the value**, so it is what a comparison table reads from each product. |
| `adminName` | string | Back-office label. Shown only as a fallback. |
| `name` | string | The label in the requested locale. Falls back to `adminName` when that locale has no translation for the attribute. |
| `type` | string | Attribute type — `select`, `text`, `boolean`, and so on. It decides how a cell is rendered: a swatch, a plain string, a tick. |

Options are **not** included. For a `select` attribute the row tells you the attribute, not its
possible values; the value a product carries arrives with the product.

## Which Attributes Appear

Three rules decide the list, and all three are set in the admin panel rather than by the request:

1. The attribute is flagged **comparable** (`is_comparable`).
2. It is assigned to an attribute group, which is what makes it part of an attribute family. A
   comparable attribute that belongs to no group is left out.
3. `name` and `price` are excluded by code. Both already appear in the head of a comparison table in
   every storefront, so repeating them as rows would duplicate them.

Nothing filters by channel or by what is currently in the comparison list — the rows are the store's
comparable attributes, whatever products the shopper has added.

## Building a Comparison Table

1. Read these rows once; they are the table's left-hand column, ordered as returned.
2. Read [List Compare Items](/api/rest-api/shop/compare/list) for the products the customer has
   added, and take the numeric id from the end of each `product` path.
3. Fetch those products, then fill each cell by looking up the attribute's `code` on the product
   payload.

## Best Practices

- **Cache the list** — it changes only when a merchant edits an attribute, so there is no reason to
  fetch it per page view.
- **Key cells by `code`, not by `name`** — the label is localised and will not match a product field.
- **Expect a missing value, not a blank row** — a product that carries no value for a comparable
  attribute simply has no such field, so render an em dash rather than dropping the row.

## Related Resources

- [List Compare Items](/api/rest-api/shop/compare/list) — the products being compared
- [Add a Product to Compare List](/api/rest-api/shop/compare/create) — add a product to the comparison list
- [List Attributes and Get One by ID](/api/rest-api/shop/attributes/get-attributes) — the full attribute records, with options and translations
- [List the Comparable Attributes](/api/graphql-api/shop/queries/get-compare-attributes) — the same operation over GraphQL
- [Compare Items](/api/rest-api/shop/compare/) — the menu overview
