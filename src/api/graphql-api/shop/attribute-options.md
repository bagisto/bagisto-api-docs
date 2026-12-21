# Work with Attribute Options

Retrieve attribute options for products in your Bagisto store, including color swatches, size options, and other product variants.

## Overview

Attribute options represent the values available for product attributes (e.g., "Red", "Large", "Cotton"). The Attribute Options API allows you to fetch these values with support for multi-language translations and swatch information.

## Base Resource Object

```json
{
  "id": "/api/shop/attribute-options/1",
  "_id": 1,
  "adminName": "Red",
  "sortOrder": 0,
  "swatchValue": "#e10e0e",
  "swatchValueUrl": null,
  "translation": {
    "id": "/api/shop/attribute-option-translations/1",
    "locale": "en",
    "label": "Red"
  }
}
```

## Get Attribute Options

`attributeOptions` returns the options of **every** attribute, ordered by ID, with cursor pagination. It takes no attribute filter — to read the options of one attribute, query that attribute and select its `options` connection, as [Get Attribute Options via Attribute](#get-attribute-options-via-attribute) shows.

### Query

```graphql
query GetAttributeOptions(
  $first: Int
  $after: String
) {
  attributeOptions(
    first: $first
    after: $after
  ) {
    edges {
      node {
        id
        _id
        adminName
        sortOrder
        swatchValue
        swatchValueUrl
        translation {
          locale
          label
        }
      }
      cursor
    }
    pageInfo {
      hasNextPage
      endCursor
      hasPreviousPage
      startCursor
    }
  }
}
```

### Variables

```json
{
  "first": 10
}
```

### Response

```json
{
  "data": {
    "attributeOptions": {
      "edges": [
        {
          "node": {
            "id": "/api/shop/attribute-options/1",
            "_id": 1,
            "adminName": "Red",
            "sortOrder": 0,
            "swatchValue": "#e10e0e",
            "swatchValueUrl": null,
            "translation": {
              "locale": "en",
              "label": "Red"
            }
          },
          "cursor": "MA=="
        },
        {
          "node": {
            "id": "/api/shop/attribute-options/2",
            "_id": 2,
            "adminName": "Green",
            "sortOrder": 1,
            "swatchValue": "#155616",
            "swatchValueUrl": null,
            "translation": {
              "locale": "en",
              "label": "Green"
            }
          },
          "cursor": "MQ=="
        }
      ],
      "pageInfo": {
        "hasNextPage": false,
        "endCursor": "MQ==",
        "hasPreviousPage": false,
        "startCursor": "MA=="
      }
    }
  }
}
```

## Get Attribute Options with Translations

Retrieve attribute options with all available translations.

### Query

```graphql
query GetAttributeOptionsWithTranslations(
  $first: Int
) {
  attributeOptions(
    first: $first
  ) {
    edges {
      node {
        id
        adminName
        sortOrder
        swatchValue
        translations(first: 10) {
          edges {
            node {
              id
              locale
              label
            }
          }
          pageInfo {
            hasNextPage
          }
        }
      }
    }
  }
}
```

### Variables

```json
{
  "first": 5
}
```

### Response

```json
{
  "data": {
    "attributeOptions": {
      "edges": [
        {
          "node": {
            "id": "/api/shop/attribute-options/1",
            "adminName": "Red",
            "sortOrder": 0,
            "swatchValue": "#e10e0e",
            "translations": {
              "edges": [
                {
                  "node": {
                    "id": "/api/shop/attribute-option-translations/1",
                    "locale": "en",
                    "label": "Red"
                  }
                },
                {
                  "node": {
                    "id": "/api/shop/attribute-option-translations/84",
                    "locale": "ar",
                    "label": "أحمر"
                  }
                },
                {
                  "node": {
                    "id": "/api/shop/attribute-option-translations/167",
                    "locale": "fr",
                    "label": "Rouge"
                  }
                }
              ],
              "pageInfo": {
                "hasNextPage": false
              }
            }
          }
        }
      ]
    }
  }
}
```

## Get Attribute Options with Swatch Images

Retrieve color or image swatches for attribute options.

### Query

```graphql
query GetSwatchOptions(
  $first: Int
) {
  attributeOptions(
    first: $first
  ) {
    edges {
      node {
        id
        adminName
        swatchValue
        swatchValueUrl
        translation {
          locale
          label
        }
      }
    }
  }
}
```

### Variables

```json
{
  "first": 20
}
```

### Response

```json
{
  "data": {
    "attributeOptions": {
      "edges": [
        {
          "node": {
            "id": "/api/shop/attribute-options/10",
            "adminName": "Pattern1",
            "swatchValue": null,
            "swatchValueUrl": "https://api-demo.bagisto.com/storage/swatches/pattern1.png",
            "translation": {
              "locale": "en",
              "label": "Pattern 1"
            }
          }
        },
        {
          "node": {
            "id": "/api/shop/attribute-options/11",
            "adminName": "Pattern2",
            "swatchValue": null,
            "swatchValueUrl": "https://api-demo.bagisto.com/storage/swatches/pattern2.png",
            "translation": {
              "locale": "en",
              "label": "Pattern 2"
            }
          }
        }
      ]
    }
  }
}
```

## Get Attribute Options via Attribute

Retrieve options as a nested resource within an attribute query. This is how you read the options of one attribute — the `options` connection is scoped to the attribute you asked for.

### Query

```graphql
query GetAttributeWithOptions($attributeId: ID!) {
  attribute(id: $attributeId) {
    id
    code
    adminName
    options(first: 20) {
      edges {
        node {
          id
          adminName
          sortOrder
          swatchValue
          translation {
            locale
            label
          }
        }
        cursor
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
}
```

### Variables

```json
{
  "attributeId": 23
}
```

### Response

```json
{
  "data": {
    "attribute": {
      "id": "/api/shop/attributes/23",
      "code": "color",
      "adminName": "Color",
      "options": {
        "edges": [
          {
            "node": {
              "id": "/api/shop/attribute-options/1",
              "adminName": "Red",
              "sortOrder": 0,
              "swatchValue": "#e10e0e",
              "translation": {
                "locale": "en",
                "label": "Red"
              }
            },
            "cursor": "MA=="
          },
          {
            "node": {
              "id": "/api/shop/attribute-options/2",
              "adminName": "Green",
              "sortOrder": 1,
              "swatchValue": "#155616",
              "translation": {
                "locale": "en",
                "label": "Green"
              }
            },
            "cursor": "MQ=="
          }
        ],
        "pageInfo": {
          "hasNextPage": false,
          "endCursor": "MQ=="
        }
      }
    }
  }
}
```

## Paginate Through Attribute Options

Use cursor-based pagination to navigate through large sets of options.

### First Page

```graphql
query GetFirstPage {
  attributeOptions(first: 10) {
    edges {
      node {
        id
        adminName
      }
      cursor
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

### Next Page

```graphql
query GetNextPage(
  $cursor: String!
) {
  attributeOptions(
    first: 10
    after: $cursor
  ) {
    edges {
      node {
        id
        adminName
      }
      cursor
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

### Variables

```json
{
  "cursor": "MQ=="
}
```

## Get All Options for a Product's Attributes

Retrieve the options a configurable product's buyer can choose from. `superAttributes` lists the attributes the product varies on, each with its own `options` connection.

### Query

```graphql
query GetProductAttributeOptions($productId: ID!) {
  product(id: $productId) {
    id
    name
    superAttributes {
      edges {
        node {
          id
          code
          adminName
          options(first: 20) {
            edges {
              node {
                id
                adminName
                swatchValue
              }
            }
          }
        }
      }
    }
  }
}
```

### Variables

```json
{
  "productId": 1
}
```

### Response

```json
{
  "data": {
    "product": {
      "id": "/api/shop/products/1",
      "name": "Awesome Shirt",
      "superAttributes": {
        "edges": [
          {
            "node": {
              "id": "/api/shop/attributes/23",
              "code": "color",
              "adminName": "Color",
              "options": {
                "edges": [
                  {
                    "node": {
                      "id": "/api/shop/attribute-options/1",
                      "adminName": "Red",
                      "swatchValue": "#e10e0e"
                    }
                  }
                ]
              }
            }
          },
          {
            "node": {
              "id": "/api/shop/attributes/24",
              "code": "size",
              "adminName": "Size",
              "options": {
                "edges": [
                  {
                    "node": {
                      "id": "/api/shop/attribute-options/6",
                      "adminName": "S",
                      "swatchValue": null
                    }
                  }
                ]
              }
            }
          }
        ]
      }
    }
  }
}
```

For a product of any other type, read the values it actually carries through `attributeValues`, where each node pairs a `value` with the `attribute` it belongs to.

## Filter Products by Attribute Option

Search for products that have a specific attribute option.

### Query

```graphql
query GetProductsByAttributeOption(
  $channel: String
  $filter: String
  $first: Int
) {
  products(
    channel: $channel
    filter: $filter
    first: $first
  ) {
    edges {
      node {
        id
        name
        sku
        price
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

`filter` is a `String` scalar holding a JSON object, not an input object — the attribute code is the key and the option ID is the value. See [Get Products](/api/graphql-api/shop/queries/get-products) for every accepted filter key.

### Variables

```json
{
  "channel": "default",
  "filter": "{\"color\": \"1\"}",
  "first": 20
}
```

### Response

```json
{
  "data": {
    "products": {
      "edges": [
        {
          "node": {
            "id": "/api/shop/products/1",
            "name": "Red Shirt",
            "sku": "SHIRT-RED-01",
            "price": "29.99",
            "attributeValues": {
              "edges": [
                {
                  "node": {
                    "value": "1",
                    "attribute": {
                      "code": "color",
                      "adminName": "Color"
                    }
                  }
                }
              ]
            }
          }
        }
      ]
    }
  }
}
```

## Field Reference

### AttributeOption Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | String | Unique identifier in format `/api/shop/attribute-options/{id}` |
| `_id` | Int | Numeric ID |
| `adminName` | String | Admin-facing option name (e.g., "Red", "Large") |
| `sortOrder` | Int | Display order of the option |
| `swatchValue` | String | Hex color code (for color attributes) or text value |
| `swatchFileName` | String | Stored file name of the swatch image |
| `swatchValueUrl` | String | URL to swatch image file |
| `translation` | Object | Single translation for current locale |
| `translations` | Connection | Collection of all translations with pagination |

### Translation Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | String | Resource identifier of the translation row. It serves no REST endpoint of its own — prefer `_id`. |
| `_id` | Int | Numeric translation ID |
| `attributeOptionId` | String | ID of the option the translation belongs to |
| `locale` | String | Language locale code (e.g., "en", "ar") |
| `label` | String | Translated label for the option |
| `swatchAlt` | String | Translated alternative text for the swatch image |

## Common Use Cases

### Display Color Swatches in Product Listing

```graphql
query GetColorOptions($attributeId: ID!) {
  attribute(id: $attributeId) {
    options(first: 50) {
      edges {
        node {
          adminName
          swatchValue
          swatchValueUrl
          translation {
            label
          }
        }
      }
    }
  }
}
```

### Build Size Guide with Options

```graphql
query GetSizeOptions($attributeId: ID!) {
  attribute(id: $attributeId) {
    options(first: 50) {
      edges {
        node {
          adminName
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

### Multi-language Product Configuration

```graphql
query GetMultiLanguageOptions {
  attributeOptions(first: 20) {
    edges {
      node {
        id
        adminName
        translations(first: 10) {
          edges {
            node {
              locale
              label
            }
          }
        }
      }
    }
  }
}
```

## Error Handling

### Unknown Attribute

Reading options through `attribute(id:)` with an ID that resolves to nothing returns `data.attribute` as `null` with an entry in `errors`:

```json
{
  "errors": [
    {
      "message": "Item not found for \"/api/shop/attributes/99999\"."
    }
  ],
  "data": {
    "attribute": null
  }
}
```

### Invalid Pagination Cursor

```json
{
  "errors": [
    {
      "message": "Invalid cursor provided"
    }
  ]
}
```

### Attribute With No Options

An attribute that holds no options — a text or boolean attribute, for instance — returns an empty `options` connection rather than an error:

```json
{
  "data": {
    "attribute": {
      "options": {
        "edges": [],
        "pageInfo": {
          "hasNextPage": false,
          "endCursor": null
        }
      }
    }
  }
}
```

## Best Practices

1. **Use Specific Fields** - Only request the fields you need
2. **Implement Pagination** - Always use pagination for large option sets; `first` and `last` default to 10 and are capped at 50
3. **Cache Results** - Cache attribute options as they change infrequently
4. **Handle Translations** - Always request translations for multi-language support
5. **Optimize Images** - Pre-load swatch images for better UX

## Related Resources

- [Products API](/api/graphql-api/shop/product/) - Product information and management
- [Categories API](/api/graphql-api/shop/category/) - Product categories
- [Pagination Guide](/api/graphql-api/pagination) - Cursor pagination documentation
- [Shop API Overview](/api/graphql-api/shop-api) - Overview of Shop API
