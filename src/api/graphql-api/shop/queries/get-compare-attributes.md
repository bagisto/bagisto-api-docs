---
outline: false
examples:
  - id: get-compare-attributes
    title: List the Comparable Attributes
    description: Retrieve the attributes the storefront compare page renders as comparison rows.
    query: |
      query compareAttributes {
        compareAttributes {
          _id
          code
          adminName
          name
          type
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "compareAttributes": [
            {
              "_id": 23,
              "code": "color",
              "adminName": "Color",
              "name": "Color",
              "type": "select"
            },
            {
              "_id": 24,
              "code": "size",
              "adminName": "Size",
              "name": "Size",
              "type": "select"
            }
          ]
        }
      }
---

# List the Comparable Attributes

## About

The `compareAttributes` query returns the attributes the storefront compare page renders as comparison rows. An attribute appears here when it is marked comparable in the admin panel **and** belongs to an attribute family; `name` and `price` are excluded, because the compare table always shows those two itself.

The query describes the **rows**, not the values. Each entry's `code` is the field on the product that holds the value for that row, so a compare table is built by reading this list once and then pulling the matching field from each product returned by [Get Compare Items](/api/graphql-api/shop/queries/get-compare-items).

Labels are returned in the requested locale, so send `X-Locale` when the compare page is rendered in a language other than the channel default.

## Authentication

This query needs only the storefront key — no customer token:

```
X-STOREFRONT-KEY: <storefrontKey>
```

The compare **list** is per-customer and does need a customer token, but the attribute rows are store-wide. See the [Authentication](/api/graphql-api/authentication) page.

## Arguments

This query takes no arguments, and it is not paginated — every comparable attribute is returned in one call.

## Possible Returns

`compareAttributes` returns a plain list of `CompareAttribute`, not a connection, so the entries are selected directly.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier of the attribute entry. |
| `_id` | `Int` | Numeric attribute ID. |
| `code` | `String` | Attribute code — also the product field that holds the value for this row. |
| `adminName` | `String` | The attribute's admin-side name. |
| `name` | `String` | The attribute label in the requested locale. Falls back to the admin name when no translation exists. |
| `type` | `String` | Attribute type, e.g. `select`, `text`, `boolean`, `price`. |

## Related Resources

- [Get Compare Items](/api/graphql-api/shop/queries/get-compare-items) — the products these rows are rendered against
- [Get a Compare Item](/api/graphql-api/shop/queries/get-compare-item) — a single comparison entry
- [Compare Overview](/api/graphql-api/shop/compare/) — how the compare list works end to end
- [Get Attribute](/api/graphql-api/shop/queries/get-attribute) — full definition of one attribute, including its options
