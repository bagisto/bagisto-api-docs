---
outline: false
examples:
  - id: list-attribute-translations
    title: List the First Page of Attribute Translations
    description: Read the first three attribute translations with their cursors and page info.
    query: |
      query attributeTranslations($first: Int, $after: String) {
        attributeTranslations(first: $first, after: $after) {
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
              attributeId
              locale
              name
            }
          }
        }
      }
    variables: |
      {
        "first": 3
      }
    response: |
      {
        "data": {
          "attributeTranslations": {
            "totalCount": 58,
            "pageInfo": {
              "hasNextPage": true,
              "endCursor": "Mg=="
            },
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "id": "/api/shop/attribute-translations/1",
                  "_id": 1,
                  "attributeId": 1,
                  "locale": "en",
                  "name": "SKU"
                }
              },
              {
                "cursor": "MQ==",
                "node": {
                  "id": "/api/shop/attribute-translations/2",
                  "_id": 2,
                  "attributeId": 2,
                  "locale": "en",
                  "name": "Name"
                }
              },
              {
                "cursor": "Mg==",
                "node": {
                  "id": "/api/shop/attribute-translations/3",
                  "_id": 3,
                  "attributeId": 3,
                  "locale": "en",
                  "name": "URL Key"
                }
              }
            ]
          }
        }
      }
    commonErrors:
      - error: invalid_key
        cause: Missing, unknown or inactive storefront key
        solution: Send a valid `X-STOREFRONT-KEY` header on every operation
  - id: list-attribute-translations-tail
    title: Read the Last Page of Attribute Translations
    description: Walk the collection backwards with last, which this connection supports.
    query: |
      query attributeTranslationsTail($last: Int) {
        attributeTranslations(last: $last) {
          totalCount
          pageInfo {
            hasPreviousPage
            startCursor
          }
          edges {
            cursor
            node {
              _id
              attributeId
              locale
              name
            }
          }
        }
      }
    variables: |
      {
        "last": 2
      }
    response: |
      {
        "data": {
          "attributeTranslations": {
            "totalCount": 58,
            "pageInfo": {
              "hasPreviousPage": true,
              "startCursor": "NTY="
            },
            "edges": [
              {
                "cursor": "NTY=",
                "node": {
                  "_id": 57,
                  "attributeId": 28,
                  "locale": "fr",
                  "name": "Titre meta"
                }
              },
              {
                "cursor": "NTc=",
                "node": {
                  "_id": 58,
                  "attributeId": 29,
                  "locale": "fr",
                  "name": "Description meta"
                }
              }
            ]
          }
        }
      }
    commonErrors:
      - error: invalid_key
        cause: Missing, unknown or inactive storefront key
        solution: Send a valid `X-STOREFRONT-KEY` header on every operation
---

# List Attribute Translations

## About

The `attributeTranslations` query returns the localized names of catalog attributes — one row per
attribute and locale, ordered by ID. It is the raw translation table behind the labels the
storefront prints beside a filter, a comparison row or a specification: `attributeId` points at the
attribute, `locale` says which language the row is for, and `name` is the label itself.

Use it to build a label dictionary once at start-up and keep rendering from it, rather than reading
every attribute per page. A client that only needs the label of the *current* locale does not need
this query at all — [Get Attributes](/api/graphql-api/shop/queries/get-attributes) already resolves
`name` for the requested locale.

The collection is public catalog data. It is **not** filtered by locale, channel or attribute, so
every row of every locale the store has is in it: narrow the result in the client by matching
`attributeId` and `locale`.

## Authentication

This query needs the storefront key only — no customer token:

```
X-STOREFRONT-KEY: <storefrontKey>
```

See the [Authentication](/api/graphql-api/authentication) page for how the key is issued and what it
unlocks.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `first` | `Int` | ❌ No | Take the first N rows, after `after` when it is given. Defaults to 10, capped at 50. `first: 0` returns an empty page. |
| `last` | `Int` | ❌ No | Without `before`, take the last N rows. Same default and cap as `first`. |
| `after` | `String` | ❌ No | Return the rows that follow this cursor. |
| `before` | `String` | ❌ No | Return the N rows that come before this cursor. |

Both directions work on this connection. See the [Pagination](/api/graphql-api/pagination) guide for
the cursor contract.

## Possible Returns

`attributeTranslations` returns an `AttributeTranslationCursorConnection`, so the rows sit behind
`edges { node { … } }` — the connection itself declares only `edges`, `pageInfo` and `totalCount`.

| Field | Type | Description |
|-------|------|-------------|
| `totalCount` | `Int!` | Number of translation rows in the whole collection, not just this page. |
| `pageInfo.hasNextPage` | `Boolean!` | Whether another page follows. |
| `pageInfo.hasPreviousPage` | `Boolean!` | Whether a page precedes this one. |
| `pageInfo.startCursor` | `String` | Cursor of the first edge on this page. |
| `pageInfo.endCursor` | `String` | Cursor of the last edge on this page — pass it as `after`. |
| `edges.cursor` | `String!` | Cursor of this edge. |
| `edges.node.id` | `ID!` | IRI of the translation, e.g. `/api/shop/attribute-translations/1`. |
| `edges.node._id` | `Int!` | Numeric translation ID. |
| `edges.node.attributeId` | `Int!` | Numeric ID of the attribute this row translates. |
| `edges.node.locale` | `String!` | Locale code of the row, e.g. `en`, `fr`, `ar`. |
| `edges.node.name` | `String` | The translated attribute label. |

An `AttributeTranslation` carries nothing else — there is no option list, no attribute object and no
timestamp on this type. Read the attribute itself through
[Get Attribute](/api/graphql-api/shop/queries/get-attribute) and its options through
[Get Attribute Options](/api/graphql-api/shop/queries/get-attribute-options).

## Related Resources

- [Get an Attribute Translation](/api/graphql-api/shop/queries/get-attribute-translation) — one row by ID or IRI
- [Get Attributes](/api/graphql-api/shop/queries/get-attributes) — attributes with `name` already resolved for the current locale
- [Get Attribute](/api/graphql-api/shop/queries/get-attribute) — a single attribute and its metadata
- [Get Attribute Options](/api/graphql-api/shop/queries/get-attribute-options) — the option rows of a select or multiselect attribute
- [Pagination](/api/graphql-api/pagination) — how cursors and page size behave
- [Identifiers](/api/graphql-api/identifiers) — the IRI and `_id` conventions
