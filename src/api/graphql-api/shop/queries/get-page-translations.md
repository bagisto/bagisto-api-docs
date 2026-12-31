---
outline: false
examples:
  - id: list-page-translations
    title: List the First Page of CMS Page Translations
    description: Read CMS page translations with their body, meta fields and locale.
    query: |
      query pageTranslations($first: Int, $after: String) {
        pageTranslations(first: $first, after: $after) {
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
              cmsPageId
              pageTitle
              urlKey
              htmlContent
              metaTitle
              metaKeywords
              metaDescription
              locale
            }
          }
        }
      }
    variables: |
      {
        "first": 2
      }
    response: |
      {
        "data": {
          "pageTranslations": {
            "totalCount": 14,
            "pageInfo": {
              "hasNextPage": true,
              "endCursor": "MQ=="
            },
            "edges": [
              {
                "cursor": "MA==",
                "node": {
                  "id": "/api/shop/page-translations/1",
                  "_id": 1,
                  "cmsPageId": 1,
                  "pageTitle": "About Us",
                  "urlKey": "about-us",
                  "htmlContent": "<h1>About Us</h1><p>We have been selling outdoor gear since 2009.</p>",
                  "metaTitle": "About Us",
                  "metaKeywords": "about us, company",
                  "metaDescription": "Who we are and what we sell.",
                  "locale": "en"
                }
              },
              {
                "cursor": "MQ==",
                "node": {
                  "id": "/api/shop/page-translations/2",
                  "_id": 2,
                  "cmsPageId": 2,
                  "pageTitle": "Return Policy",
                  "urlKey": "return-policy",
                  "htmlContent": "<h1>Return Policy</h1><p>Returns are accepted within 30 days.</p>",
                  "metaTitle": "Return Policy",
                  "metaKeywords": "returns, refunds",
                  "metaDescription": "How to return an order.",
                  "locale": "en"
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
  - id: list-page-translations-tail
    title: Read the Last Page of CMS Page Translations
    description: Walk the collection backwards with last to reach the most recently added locale rows.
    query: |
      query pageTranslationsTail($last: Int) {
        pageTranslations(last: $last) {
          totalCount
          pageInfo {
            hasPreviousPage
            startCursor
          }
          edges {
            cursor
            node {
              _id
              cmsPageId
              pageTitle
              urlKey
              locale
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
          "pageTranslations": {
            "totalCount": 14,
            "pageInfo": {
              "hasPreviousPage": true,
              "startCursor": "MTI="
            },
            "edges": [
              {
                "cursor": "MTI=",
                "node": {
                  "_id": 13,
                  "cmsPageId": 6,
                  "pageTitle": "Politique de retour",
                  "urlKey": "politique-de-retour",
                  "locale": "fr"
                }
              },
              {
                "cursor": "MTM=",
                "node": {
                  "_id": 14,
                  "cmsPageId": 7,
                  "pageTitle": "À propos de nous",
                  "urlKey": "a-propos-de-nous",
                  "locale": "fr"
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

# List CMS Page Translations

## About

The `pageTranslations` query returns the per-locale content of the store's CMS pages — one row per
page and locale, ordered by ID. Each row carries the whole translated page: its title, its URL key,
its HTML body and its three meta fields, plus the `cmsPageId` it belongs to and the `locale` it is
written in.

It is the translation table behind the CMS pages themselves. For rendering a page the storefront
normally reads [Get Page](/api/graphql-api/shop/queries/get-page) by URL key, which already resolves
the content for the current locale; reach for `pageTranslations` when a client needs the *other*
locales too — to build a language switcher that knows each locale's own URL key, or to prefetch
static content for an offline shell.

Two things to keep in mind. The collection takes no filter arguments, so narrow it in the client by
matching `cmsPageId` and `locale`. And unlike [Get Pages](/api/graphql-api/shop/queries/get-pages),
which is restricted to the current channel, the translation rows are **not** channel-scoped — a
multi-channel store sees translations of pages that its own channel does not publish.

## Authentication

This query needs the storefront key only — no customer token:

```
X-STOREFRONT-KEY: <storefrontKey>
```

See the [Authentication](/api/graphql-api/authentication) page.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `first` | `Int` | ❌ No | Take the first N rows, after `after` when it is given. Defaults to 10, capped at 50. `first: 0` returns an empty page. |
| `last` | `Int` | ❌ No | Without `before`, take the last N rows. Same default and cap as `first`. |
| `after` | `String` | ❌ No | Return the rows that follow this cursor. |
| `before` | `String` | ❌ No | Return the N rows that come before this cursor. |

Both directions work on this connection. See the [Pagination](/api/graphql-api/pagination) guide.

## Possible Returns

`pageTranslations` returns a `PageTranslationCursorConnection`, so the rows sit behind
`edges { node { … } }` — the connection itself declares only `edges`, `pageInfo` and `totalCount`.

| Field | Type | Description |
|-------|------|-------------|
| `totalCount` | `Int!` | Number of translation rows in the whole collection, not just this page. |
| `pageInfo.hasNextPage` | `Boolean!` | Whether another page follows. |
| `pageInfo.hasPreviousPage` | `Boolean!` | Whether a page precedes this one. |
| `pageInfo.startCursor` | `String` | Cursor of the first edge on this page. |
| `pageInfo.endCursor` | `String` | Cursor of the last edge on this page — pass it as `after`. |
| `edges.cursor` | `String!` | Cursor of this edge. |
| `edges.node.id` | `ID!` | IRI of the translation, e.g. `/api/shop/page-translations/1`. |
| `edges.node._id` | `Int!` | Numeric translation ID. |
| `edges.node.cmsPageId` | `Int!` | Numeric ID of the CMS page this row translates. |
| `edges.node.pageTitle` | `String!` | Translated page title. |
| `edges.node.urlKey` | `String!` | Translated URL key — the slug this locale's page is reached by. |
| `edges.node.htmlContent` | `String` | Translated page body as HTML. |
| `edges.node.metaTitle` | `String` | Translated meta title. |
| `edges.node.metaKeywords` | `String` | Translated meta keywords. |
| `edges.node.metaDescription` | `String` | Translated meta description. |
| `edges.node.locale` | `String!` | Locale code of the row, e.g. `en`, `fr`, `ar`. |

`htmlContent` is stored HTML written by the store's staff. Render it through the same sanitizer the
client uses for any other CMS body, and keep `first` low when you select it — a page body is far
larger than the rest of the row.

## Related Resources

- [Get a Single CMS Page Translation by ID](/api/graphql-api/shop/queries/get-page-translation) — one row by ID or IRI
- [Get Page](/api/graphql-api/shop/queries/get-page) — a CMS page resolved for the current locale and channel
- [Get Pages](/api/graphql-api/shop/queries/get-pages) — the CMS pages of the current channel
- [Pagination](/api/graphql-api/pagination) — how cursors and page size behave
- [Identifiers](/api/graphql-api/identifiers) — the IRI and `_id` conventions
