---
outline: false
examples:
  - id: get-page-translation
    title: Get a Single CMS Page Translation by ID
    description: One CMS page translation row by its own numeric id — the locale-specific title, URL key, body and meta fields of a page.
    request: |
      curl -X GET "http://localhost/api/shop/page-translations/1" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      {
        "id": 1,
        "pageTitle": "About Us (Updated)",
        "urlKey": "about-us",
        "htmlContent": "<h1>About Us</h1>",
        "metaTitle": "about us",
        "metaDescription": "",
        "metaKeywords": "aboutus",
        "locale": "en",
        "cmsPageId": 1
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: missing_key — no X-STOREFRONT-KEY header was sent
        solution: Send the storefront key of the channel you are reading.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Use a valid, active key for this channel and check its IP allow list.
      - error: 404 Not Found
        cause: No translation row with this id — it does not exist, or the page it belonged to was deleted, which cascades to its translations
        solution: Take the id from GET /api/shop/page-translations, or from the `_id` of a page's embedded translation.
---

# Get a Single CMS Page Translation by ID

One row of the CMS page translation table: the title, URL key, HTML body and meta fields of a single page **in a single locale**. The shape is identical to a row of [List CMS Page Translations](/api/rest-api/shop/cms-pages/list-page-translations), returned on its own rather than inside an array.

A storefront rarely calls this to render a page — `GET /api/shop/pages/{id}` already returns the right locale's content embedded, in one request. This operation is for a client that holds a translation id and wants that exact row: re-reading one locale after a content update, say, or following the `_id` of a page's embedded `translation`.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/page-translations/{id}` | GET |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Page translation ID — the id of the **translation row**, not of the page. The specification types it as a string; in practice it is the numeric id from the translation listing, or the `_id` of a page's embedded `translation`. |

Sending a page id here returns the wrong row or a `404`: the two tables number independently, and a page's own id (`152` in the pages examples) has nothing to do with its translation's (`297`).

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key (`pk_storefront_…`) |
| `Accept` | No | `application/json` |
| `X-Locale` | No | Declared on the operation, but it does **not** select the row — the row's own `locale` is fixed by the id you asked for. |
| `X-Channel` | No | Declared on the operation, but it does **not** restrict the lookup — see below. |
| `X-Currency` | No | Declared on the operation but changes nothing here — a CMS page carries no prices. |

The operation declares no query parameters, and the resource registers no filters.

## Response Fields

`200 OK`, one translation row.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Numeric id of this translation row. |
| `pageTitle` | string | Translated page title. |
| `urlKey` | string | The slug this locale's page is reached by. |
| `htmlContent` | string \| null | The page body as raw HTML, exactly as authored in the admin panel. The column is nullable. |
| `metaTitle` | string \| null | SEO meta title. |
| `metaDescription` | string \| null | SEO meta description. |
| `metaKeywords` | string \| null | SEO meta keywords. |
| `locale` | string | Locale code of the row, e.g. `en`, `fr`, `ar`. |
| `cmsPageId` | integer | Numeric id of the CMS page this row translates — pass it to [Get a Single CMS Page by ID](/api/rest-api/shop/cms-pages/get-page) for the page itself. |

There are no `createdAt` and `updatedAt` fields: the underlying table keeps no timestamps.

`id` here is the plain numeric id. The same row embedded inside a page payload instead appears as an IRI string with a separate `_id`, and its `cmsPageId` is a string there rather than an integer.

## Not Channel-Scoped

`GET /api/shop/pages/{id}` answers `404` for a page published only on another channel. This operation applies no channel restriction at all, so a translation of such a page is returned with `200`. A `200` here is therefore not evidence that the current channel publishes the page — confirm that with `GET /api/shop/pages/{id}` using the row's `cmsPageId` before rendering it.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `401` | `missing_key` | No `X-STOREFRONT-KEY` header. The body also names `header_name` and `key_type`. |
| `403` | `invalid_key` | The key is invalid or inactive, or not allowed from this IP address. |
| `404` | — | No translation row with this id. |

The `404` is a problem document rather than the storefront-key error shape:

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Not Found"
}
```

Deleting a page cascades to its translations, so a translation id that worked yesterday answering `404` today usually means the page itself is gone rather than that one language was removed.

## Related Resources

- [List CMS Page Translations](/api/rest-api/shop/cms-pages/list-page-translations) — every row, paginated
- [Get a Single CMS Page by ID](/api/rest-api/shop/cms-pages/get-page) — the page this row belongs to, with the current locale's content already embedded
- [CMS Pages overview](/api/rest-api/shop/cms-pages/) — how the two resources differ
- [Get a Single CMS Page Translation by ID](/api/graphql-api/shop/queries/get-page-translation) — the GraphQL equivalent
- [Admin CMS Pages](/api/rest-api/admin/cms/pages/) — the authoring side
