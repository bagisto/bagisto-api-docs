---
outline: false
examples:
  - id: get-bundle-option-product
    title: Get a Bundle Option Product With Its Group and Product
    description: Retrieve one selectable bundle item by its IRI, with the option group it belongs to and the product it offers.
    query: |
      query ProductBundleOptionProduct($id: ID!) {
        productBundleOptionProduct(id: $id) {
          id
          _id
          qty
          isDefault
          isUserDefined
          sortOrder
          bundleOption {
            _id
            type
            isRequired
            translation {
              label
            }
          }
          product {
            _id
            name
            sku
            price
            formattedPrice
          }
        }
      }
    variables: |
      {
        "id": "/api/shop/product-bundle-option-products/1"
      }
    response: |
      {
        "data": {
          "productBundleOptionProduct": {
            "id": "/api/shop/product-bundle-option-products/1",
            "_id": 1,
            "qty": 1,
            "isDefault": true,
            "isUserDefined": true,
            "sortOrder": 0,
            "bundleOption": {
              "_id": 1,
              "type": "radio",
              "isRequired": true,
              "translation": {
                "label": "Bundle Option 1"
              }
            },
            "product": {
              "_id": 2512,
              "name": "Arctic Cozy Knit Unisex Beanie",
              "sku": "SP-001",
              "price": 14,
              "formattedPrice": "$14.00"
            }
          }
        }
      }
    commonErrors:
      - error: NOT_FOUND
        cause: No bundle option product carries that ID
        solution: Take the ID from an option's bundleOptionProducts connection rather than constructing it
  - id: get-bundle-option-product-media
    title: Get a Bundle Item With the Offered Product's Gallery
    description: Retrieve one bundle item by its numeric ID and read the images of the product it offers, for a bundle picker that shows thumbnails.
    query: |
      query BundleItemThumbnail($id: ID!) {
        productBundleOptionProduct(id: $id) {
          _id
          qty
          isDefault
          product {
            _id
            name
            sku
            price
            images(first: 1) {
              edges {
                node {
                  _id
                  publicPath
                  altText
                  position
                }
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
          "productBundleOptionProduct": {
            "_id": 1,
            "qty": 1,
            "isDefault": true,
            "product": {
              "_id": 2512,
              "name": "Arctic Cozy Knit Unisex Beanie",
              "sku": "SP-001",
              "price": 14,
              "images": {
                "edges": [
                  {
                    "node": {
                      "_id": 851,
                      "publicPath": "https://api-demo.bagisto.com/storage/product/2512/Muc0qeWks34MTZaxf38s6DBmfqMqrCxku81Uo8EB.webp",
                      "altText": "Blue running shoe, side view",
                      "position": 1
                    }
                  }
                ]
              }
            }
          }
        }
      }
    commonErrors:
      - error: Empty images
        cause: The offered product has no gallery images
        solution: Fall back to the parent bundle product's own images
---

# Get a Single Bundle Option Product

## About

The `productBundleOptionProduct` query returns **one selectable product inside a bundle option group**. The row is the link, not the product: it carries the quantity the item contributes, whether it is preselected, whether the shopper may change its quantity, and its position in the group. The saleable detail — name, SKU, price, images — lives on the `product` field.

Use this query when you already hold a row ID: re-reading one item after a shopper changed a selection, validating an ID before sending it to [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart), or fetching the thumbnail of a single choice. To render a whole option group, read the group instead — [Get a Bundle Option](/api/graphql-api/shop/queries/get-product-bundle-option) returns every item with the group in one request.

## Authentication

This query is public. Send the storefront key on the request; no `Authorization` header is needed:

```
X-STOREFRONT-KEY: <storefrontKey>
```

Confirmed from the package source: the resource declares no `security` expression, and the package's own tests exercise it with the storefront key alone. See [Authentication](/api/graphql-api/authentication).

Nothing narrows the result to a storefront-visible product — a row is returned by ID whatever the visibility of the bundle or the item. Read `product` if that matters to your client.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `ID!` | ✅ Yes | Identifier of the row — the IRI form (`/api/shop/product-bundle-option-products/1`) or the numeric ID as a string (`"1"`). An unknown ID is an error, not a `null`. |

See [Identifiers](/api/graphql-api/identifiers) for which form to store and which to send back.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier — `/api/shop/product-bundle-option-products/1`. |
| `_id` | `Int!` | Numeric row ID. This is the key [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart) expects inside its `bundleOptions` JSON. |
| `qty` | `Int!` | Quantity of the product this row contributes to the bundle. |
| `isDefault` | `Boolean!` | Whether the item is preselected when the group is first rendered. Cast by the resource, so it is a real boolean on every database engine. |
| `isUserDefined` | `Boolean!` | Whether the shopper may change `qty` for this item. Also cast to a real boolean. |
| `sortOrder` | `Int!` | Position of the item inside its group. |
| `bundleOption` | `ProductBundleOption` | The option group the item belongs to — read `type`, `isRequired` and `translation { label }` from it. |
| `product` | `Product` | The product being offered. Everything saleable about the item is read here. |

### Quantity, in Two Places

Two fields govern quantity and they answer different questions:

- `qty` is the quantity **this row** contributes when the item is selected.
- `isUserDefined` says whether the shopper may override it. A `checkbox` or `multiselect` group fixes the quantity whatever this flag says; a `radio` or `select` group lets the shopper set it when the flag is true.

Read `bundleOption { type }` alongside both before deciding whether to render a quantity input.

## Error Handling

An unknown ID is an **error**, not an empty result. The package's own test asserts the shape: the response is HTTP 200, `data.productBundleOptionProduct` is `null`, and `errors` is non-empty with `productBundleOptionProduct` in the entry's `path`.

```json
{
  "data": {
    "productBundleOptionProduct": null
  },
  "errors": [
    {
      "path": ["productBundleOptionProduct"]
    }
  ]
}
```

The message text is generated by the framework's item resolver and is not asserted anywhere in the package, so treat a `null` payload alongside an `errors` entry as the not-found signal rather than matching on the wording.

## Related Resources

- [List Bundle Option Products](/api/graphql-api/shop/queries/get-product-bundle-option-products) — every item in the store, cursor-paginated
- [Get a Bundle Option](/api/graphql-api/shop/queries/get-product-bundle-option) — the group this item belongs to
- [List Bundle Options](/api/graphql-api/shop/queries/get-product-bundle-options) — every group in the store
- [Get Product](/api/graphql-api/shop/queries/get-product) — the whole bundle product in one request
- [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart) — where the option and item IDs are sent
