---
outline: false
examples:
  - id: get-attribute-translation
    title: Get One Attribute Translation
    description: Read a single attribute translation by its IRI.
    query: |
      query attributeTranslation($id: ID!) {
        attributeTranslation(id: $id) {
          id
          _id
          attributeId
          locale
          name
        }
      }
    variables: |
      {
        "id": "/api/shop/attribute-translations/1"
      }
    response: |
      {
        "data": {
          "attributeTranslation": {
            "id": "/api/shop/attribute-translations/1",
            "_id": 1,
            "attributeId": 1,
            "locale": "en",
            "name": "SKU"
          }
        }
      }
    commonErrors:
      - error: Attribute translation not found
        cause: No translation row carries that ID
        solution: Read the IDs from the attributeTranslations collection first
      - error: Invalid ID format
        cause: The id is neither a numeric ID nor an attribute-translation IRI
        solution: Pass `1` or `/api/shop/attribute-translations/1`
      - error: invalid_key
        cause: Missing, unknown or inactive storefront key
        solution: Send a valid `X-STOREFRONT-KEY` header on every operation
---

# Get an Attribute Translation

## About

The `attributeTranslation` query returns one row of the attribute translation table: the label of a
single attribute in a single locale. It answers "what is attribute 1 called in this language", once
you already hold the row's ID — typically from
[List Attribute Translations](/api/graphql-api/shop/queries/get-attribute-translations).

This is public catalog data, the same row the collection returns. It is not scoped to the current
locale: the row's own `locale` field says which language it belongs to, so a row of another locale
is readable here too.

## Authentication

This query needs the storefront key only — no customer token:

```
X-STOREFRONT-KEY: <storefrontKey>
```

See the [Authentication](/api/graphql-api/authentication) page.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `ID!` | ✅ Yes | Identifier of the translation row — the numeric ID (`1`) or the IRI form (`/api/shop/attribute-translations/1`). |

Both forms are accepted, as described on the [Identifiers](/api/graphql-api/identifiers) page. An
unknown ID is reported as an error, not as `null`.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI of the translation, e.g. `/api/shop/attribute-translations/1`. |
| `_id` | `Int!` | Numeric translation ID. |
| `attributeId` | `Int!` | Numeric ID of the attribute this row translates. |
| `locale` | `String!` | Locale code of the row, e.g. `en`, `fr`, `ar`. |
| `name` | `String` | The translated attribute label. |

Those five fields are everything `AttributeTranslation` declares — the type holds no attribute
object, no option list and no timestamps.

## Error Handling

### Translation Not Found

```json
{
  "errors": [
    {
      "message": "Attribute translation not found",
      "path": ["attributeTranslation"]
    }
  ]
}
```

### Invalid Identifier

```json
{
  "errors": [
    {
      "message": "Invalid ID format. Expected IRI format like \"/api/shop/attribute-translations/1\" or numeric ID",
      "path": ["attributeTranslation"]
    }
  ]
}
```

### Missing Identifier

An empty `id` is refused before the lookup runs, with **"Attribute translation ID is required"**.

## Related Resources

- [List Attribute Translations](/api/graphql-api/shop/queries/get-attribute-translations) — the collection this row comes from
- [Get Attribute](/api/graphql-api/shop/queries/get-attribute) — the attribute itself, with `name` resolved for the current locale
- [Get Attributes](/api/graphql-api/shop/queries/get-attributes) — every storefront attribute
- [Get Attribute Options](/api/graphql-api/shop/queries/get-attribute-options) — the options of a select or multiselect attribute
- [Identifiers](/api/graphql-api/identifiers) — numeric ID versus IRI
