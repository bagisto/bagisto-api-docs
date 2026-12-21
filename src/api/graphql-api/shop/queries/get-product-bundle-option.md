---
outline: false
examples:
  - id: get-bundle-option
    title: Get a Bundle Option With Its Selectable Products
    description: Retrieve one option group by its IRI, together with its parent bundle product and the items a shopper can pick from it.
    query: |
      query ProductBundleOption($id: ID!) {
        productBundleOption(id: $id) {
          id
          _id
          type
          isRequired
          sortOrder
          translation {
            label
          }
          product {
            _id
            name
            sku
            type
          }
          bundleOptionProducts {
            totalCount
            edges {
              node {
                _id
                qty
                isDefault
                isUserDefined
                sortOrder
                product {
                  _id
                  name
                  sku
                  price
                  formattedPrice
                }
              }
            }
          }
        }
      }
    variables: |
      {
        "id": "/api/shop/product-bundle-options/1"
      }
    response: |
      {
        "data": {
          "productBundleOption": {
            "id": "/api/shop/product-bundle-options/1",
            "_id": 1,
            "type": "radio",
            "isRequired": true,
            "sortOrder": 0,
            "translation": {
              "label": "Bundle Option 1"
            },
            "product": {
              "_id": 2517,
              "name": "Arctic Frost Winter Accessories Bundle",
              "sku": "BP-001",
              "type": "bundle"
            },
            "bundleOptionProducts": {
              "totalCount": 1,
              "edges": [
                {
                  "node": {
                    "_id": 1,
                    "qty": 1,
                    "isDefault": true,
                    "isUserDefined": true,
                    "sortOrder": 0,
                    "product": {
                      "_id": 2512,
                      "name": "Arctic Cozy Knit Unisex Beanie",
                      "sku": "SP-001",
                      "price": 14,
                      "formattedPrice": "$14.00"
                    }
                  }
                }
              ]
            }
          }
        }
      }
    commonErrors:
      - error: NOT_FOUND
        cause: No bundle option carries that ID
        solution: Take the ID from a product's bundleOptions connection rather than constructing it
  - id: get-bundle-option-labels
    title: Read Every Locale Label of a Bundle Option
    description: Retrieve an option group by its numeric ID and read its stored label in each locale the store supports.
    query: |
      query BundleOptionLabels($id: ID!) {
        productBundleOption(id: $id) {
          _id
          type
          translation {
            locale
            label
          }
          translations {
            totalCount
            edges {
              node {
                _id
                locale
                label
              }
            }
          }
        }
      }
    variables: |
      {
        "id": "1"
      }
    response: |
      {
        "data": {
          "productBundleOption": {
            "_id": 1,
            "type": "radio",
            "translation": {
              "locale": "en",
              "label": "Bundle Option 1"
            },
            "translations": {
              "totalCount": 2,
              "edges": [
                {
                  "node": {
                    "_id": 1,
                    "locale": "en",
                    "label": "Bundle Option 1"
                  }
                },
                {
                  "node": {
                    "_id": 5,
                    "locale": "fr",
                    "label": "Option 1 du lot"
                  }
                }
              ]
            }
          }
        }
      }
    commonErrors:
      - error: Unexpected locale
        cause: The store has no label stored for the requested locale
        solution: Fall back to the value translation returns, which already resolves to the fallback locale
---

# Get a Bundle Option

## About

The `productBundleOption` query returns a **single bundle option** — one of the choice groups a shopper resolves when buying a bundle-type product. The group carries its render type, whether it is mandatory, its position on the product page, its localized label, the bundle product that owns it, and the items the shopper can pick from it.

Reach for this query when you already hold an option ID: re-reading a group after the shopper changed a selection, validating an ID before sending it to [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart), or loading the items of one group lazily. To render a whole bundle product page, query the product once and select `bundleOptions` — [Get Product](/api/graphql-api/shop/queries/get-product) returns every group with the rest of the product in one request.

## Authentication

This query is public. Send the storefront key on the request; no `Authorization` header is needed:

```
X-STOREFRONT-KEY: <storefrontKey>
```

Confirmed from the package source: the resource declares no `security` expression, and the package's own tests exercise it with the storefront key alone. See [Authentication](/api/graphql-api/authentication).

Nothing narrows the result to a storefront-visible product — an option is returned by ID whatever the visibility of the bundle that owns it. Read `product` on the option if that matters to your client.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `ID!` | ✅ Yes | Identifier of the option — the IRI form (`/api/shop/product-bundle-options/1`) or the numeric ID as a string (`"1"`). An unknown ID is an error, not a `null`. |

See [Identifiers](/api/graphql-api/identifiers) for which form to store and which to send back.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier — `/api/shop/product-bundle-options/1`. |
| `_id` | `Int!` | Numeric option ID. This is the key [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart) expects in its `bundleOptions` JSON. |
| `type` | `String!` | How the group is rendered and how many items it accepts — `select`, `radio`, `checkbox` or `multiselect`. |
| `isRequired` | `Boolean!` | Whether the shopper must resolve this group. The resource casts it, so it is a real boolean on every database engine. |
| `sortOrder` | `Int!` | Position of the group on the product page. |
| `product` | `Product` | The bundle product that owns the group. |
| `bundleOptionProducts` | `ProductBundleOptionProductCursorConnection` | The selectable products in the group, behind `edges { node { … } }`. |
| `translation` | `ProductBundleOptionTranslation` | The label row for the current locale, falling back to the store's fallback locale and then to the first stored row. |
| `translation.locale` | `String!` | Locale code of the resolved row. |
| `translation.label` | `String` | The group's shopper-facing label. `ProductBundleOption` declares no `label` field of its own for reading — read it here. |
| `translation.productBundleOptionId` | `Int!` | Numeric ID of the option the row belongs to. |
| `translations` | `ProductBundleOptionTranslationCursorConnection` | Every stored label, one row per locale. |

### Option Type and Quantity

`type` decides who controls the quantity of each selected item, which is why it belongs in the same read as `bundleOptionProducts`:

| `type` | Shopper picks | Quantity |
|---|---|---|
| `radio`, `select` | Exactly one item | The shopper may set it, within what `isUserDefined` allows on the item |
| `checkbox`, `multiselect` | Any number of items | Fixed by the merchant — the item's own `qty` |

The nested `bundleOptionProducts` field always answers with the **first page** of the group's items — the provider fixes the page at one, so `after` on the nested field does not advance it. Page past the first page with [List Bundle Option Products](/api/graphql-api/shop/queries/get-product-bundle-option-products).

## Error Handling

An unknown ID is an **error**, not an empty result. The package's own test asserts the shape: the response is HTTP 200, `data.productBundleOption` is `null`, and `errors` is non-empty with `productBundleOption` in the entry's `path`.

```json
{
  "data": {
    "productBundleOption": null
  },
  "errors": [
    {
      "path": ["productBundleOption"]
    }
  ]
}
```

The message text is generated by the framework's item resolver and is not asserted anywhere in the package, so treat a `null` payload alongside an `errors` entry as the not-found signal rather than matching on the wording.

## Related Resources

- [List Bundle Options](/api/graphql-api/shop/queries/get-product-bundle-options) — every group in the store, cursor-paginated
- [Get a Single Bundle Option Product](/api/graphql-api/shop/queries/get-product-bundle-option-product) — one selectable item of a group
- [List Bundle Option Products](/api/graphql-api/shop/queries/get-product-bundle-option-products) — page a group's items past the first page
- [Get Product](/api/graphql-api/shop/queries/get-product) — the whole bundle product in one request
- [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart) — where the option and item IDs are sent
