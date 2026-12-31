---
outline: false
examples:
  - id: get-page-translation
    title: Get One CMS Page Translation
    description: Read a single CMS page translation, body and meta fields included, by its IRI.
    query: |
      query pageTranslation($id: ID!) {
        pageTranslation(id: $id) {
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
    variables: |
      {
        "id": "/api/shop/page-translations/1"
      }
    response: |
      {
        "data": {
          "pageTranslation": {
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
        }
      }
    commonErrors:
      - error: Page translation not found
        cause: No translation row carries that ID
        solution: Read the IDs from the pageTranslations collection first
      - error: Invalid ID format
        cause: The id is neither a numeric ID nor a page-translation IRI
        solution: Pass `1` or `/api/shop/page-translations/1`
      - error: invalid_key
        cause: Missing, unknown or inactive storefront key
        solution: Send a valid `X-STOREFRONT-KEY` header on every operation
---

# Get a Single CMS Page Translation by ID

## About

The `pageTranslation` query returns one row of the CMS page translation table: a single page in a
single locale, with its translated title, URL key, HTML body and meta fields. Use it once you hold
the row's ID — usually from
[List CMS Page Translations](/api/graphql-api/shop/queries/get-page-translations) — and want the
whole body without paging the collection again.

For rendering the page a shopper asked for, prefer
[Get Page](/api/graphql-api/shop/queries/get-page): it takes the URL key, is restricted to the
current channel, and already resolves the content for the current locale. This query is the
locale-explicit form — the row's own `locale` field says which language it is, so a row of a locale
other than the current one is readable here too, and the row is **not** channel-scoped.

## Authentication

This query needs the storefront key only — no customer token:

```
X-STOREFRONT-KEY: <storefrontKey>
```

See the [Authentication](/api/graphql-api/authentication) page.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `ID!` | ✅ Yes | Identifier of the translation row — the numeric ID (`1`) or the IRI form (`/api/shop/page-translations/1`). |

Both forms are accepted, as described on the [Identifiers](/api/graphql-api/identifiers) page. An
unknown ID is reported as an error, not as `null`.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI of the translation, e.g. `/api/shop/page-translations/1`. |
| `_id` | `Int!` | Numeric translation ID. |
| `cmsPageId` | `Int!` | Numeric ID of the CMS page this row translates. |
| `pageTitle` | `String!` | Translated page title. |
| `urlKey` | `String!` | Translated URL key — the slug this locale's page is reached by. |
| `htmlContent` | `String` | Translated page body as HTML. |
| `metaTitle` | `String` | Translated meta title. |
| `metaKeywords` | `String` | Translated meta keywords. |
| `metaDescription` | `String` | Translated meta description. |
| `locale` | `String!` | Locale code of the row, e.g. `en`, `fr`, `ar`. |

Those ten fields are everything `PageTranslation` declares — there is no page object and no
timestamps on this type. `htmlContent` is HTML written by the store's staff: render it through the
same sanitizer the client uses for any other CMS body.

## Error Handling

### Translation Not Found

```json
{
  "errors": [
    {
      "message": "Page translation not found",
      "path": ["pageTranslation"]
    }
  ]
}
```

### Invalid Identifier

```json
{
  "errors": [
    {
      "message": "Invalid ID format. Expected IRI format like \"/api/shop/page-translations/1\" or numeric ID",
      "path": ["pageTranslation"]
    }
  ]
}
```

### Missing Identifier

An empty `id` is refused before the lookup runs, with **"Page translation ID is required"**.

## Related Resources

- [List CMS Page Translations](/api/graphql-api/shop/queries/get-page-translations) — the collection this row comes from
- [Get Page](/api/graphql-api/shop/queries/get-page) — a CMS page by URL key, resolved for the current locale and channel
- [Get Pages](/api/graphql-api/shop/queries/get-pages) — the CMS pages of the current channel
- [Identifiers](/api/graphql-api/identifiers) — numeric ID versus IRI
