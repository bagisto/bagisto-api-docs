---
outline: false
examples:
  - id: list-page-translations
    title: List CMS Page Translations
    description: The raw translation rows behind the CMS pages — one row per page and locale, every locale returned at once.
    request: |
      curl -X GET "http://localhost/api/shop/page-translations" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      [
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
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: missing_key — no X-STOREFRONT-KEY header was sent
        solution: Send the storefront key of the channel you are reading.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Use a valid, active key for this channel and check its IP allow list.
  - id: list-page-translations-paged
    title: Page Through the Translation Rows
    description: The collection is paginated with page and per_page, and emits the pagination headers. Both parameters are honoured here, unlike on the page listing.
    request: |
      curl -X GET "http://localhost/api/shop/page-translations?page=1&per_page=50" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      [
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
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: missing_key — no X-STOREFRONT-KEY header was sent
        solution: Send the storefront key of the channel you are reading.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Use a valid, active key for this channel and check its IP allow list.
---

# List CMS Page Translations

The per-locale content rows behind the store's CMS pages — one row per page and locale, each carrying the whole translated page: its title, its URL key, its HTML body, its three meta fields, the `cmsPageId` it belongs to and the `locale` it is written in. The response is a bare JSON array.

This is the translation table read directly. For rendering a page, [List CMS Pages](/api/rest-api/shop/cms-pages/list-pages) is the better call: it already resolves the right locale and returns one translation per page. Reach for this operation when a client needs the *other* locales too — a language switcher that links to each locale's own URL key, or a prefetch of static content for an offline shell.

Two things shape how a client uses it. The collection takes **no filters**, so narrow it yourself by matching `cmsPageId` and `locale`. And it is **not channel-scoped**: a multi-channel store sees translation rows of pages its own channel does not publish.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/page-translations` | GET |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key (`pk_storefront_…`) |
| `Accept` | No | `application/json` |
| `X-Locale` | No | Declared on the operation, but it does **not** filter these rows — every locale is returned whatever it says. |
| `X-Channel` | No | Declared on the operation, but it does **not** restrict these rows — see below. |
| `X-Currency` | No | Declared on the operation but changes nothing here — a CMS page carries no prices. |

## Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | integer | `1` | Page number, 1-based. |
| `per_page` | integer | `10` | Rows per page, capped at 100. |

Both are honoured here. This operation keeps the framework's own collection handling, so `per_page` is the parameter that changes the page size — the opposite of [List CMS Pages](/api/rest-api/shop/cms-pages/list-pages), whose provider reads `itemsPerPage` instead. Do not carry one page's habit over to the other.

No other parameter is declared, and because the resource registers no filters and no custom provider, no other parameter has an effect: there is no `locale`, `url_key` or `cms_page_id` filter on this collection.

### Pagination Headers

The collection comes back as a paginator, so the response carries `X-Total-Count`, `X-Page`, `X-Per-Page` and `X-Total-Pages`. `X-Total-Count` is the number of translation rows in the whole table, not the number of pages the store has — a store with 6 pages in 4 locales reports 24. See [Pagination](/api/rest-api/introduction#pagination).

### Not Channel-Scoped

`GET /api/shop/pages` is restricted to the pages assigned to the current channel. These translation rows are not: the resource has no channel filter, so a row belonging to a page published only on another channel is still returned. A client that renders content straight from this listing would show pages the channel does not publish. Resolve the page set from `/api/shop/pages` first, keep the `_id` values, and use this listing only to fill in the locales for those ids.

## Response Fields

`200 OK`, a bare array of translation rows. The resource declares no sort order, so do not rely on the order rows arrive in; sort client-side when it matters.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Numeric id of the translation row — the value to send as `{id}` on the single-translation endpoint. |
| `pageTitle` | string | Translated page title. |
| `urlKey` | string | The slug this locale's page is reached by. Each locale may carry a different one. |
| `htmlContent` | string \| null | The page body as raw HTML, exactly as authored in the admin panel. The column is nullable. |
| `metaTitle` | string \| null | SEO meta title. |
| `metaDescription` | string \| null | SEO meta description. |
| `metaKeywords` | string \| null | SEO meta keywords. |
| `locale` | string | Locale code of the row, e.g. `en`, `fr`, `ar`. |
| `cmsPageId` | integer | Numeric id of the CMS page this row translates. |

There are no `createdAt` and `updatedAt` fields: the underlying table keeps no timestamps. The page itself carries them — read them from `/api/shop/pages`.

`id` here is the plain numeric id. The same row embedded inside a page payload instead appears as an IRI string with a separate `_id`, and its `cmsPageId` is a string there rather than an integer. Normalise one way or the other in the client if you handle both shapes.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `401` | `missing_key` | No `X-STOREFRONT-KEY` header. The body also names `header_name` and `key_type`. |
| `403` | `invalid_key` | The key is invalid or inactive, or not allowed from this IP address. |

```json
{
  "message": "X-STOREFRONT-KEY header is required",
  "error": "missing_key",
  "header_name": "X-STOREFRONT-KEY",
  "key_type": "shop"
}
```

No `404` is declared: an empty table or a page number past the end answers `200` with `[]`.

## Building a Language Switcher

The switcher a CMS page needs is the set of URL keys the same page carries in the store's other locales, which is exactly what one `cmsPageId` selects out of this collection.

1. Resolve the page the shopper is on — `GET /api/shop/pages?url_key=about-us` — and keep its `_id`.
2. Read this collection with a page size large enough for the store's content, following the pagination headers until `X-Page` reaches `X-Total-Pages`.
3. Keep the rows whose `cmsPageId` equals that `_id`, and build one link per `locale` from that row's own `urlKey`.

Leave `htmlContent` out of any cache you build this way unless you intend to render from it — it is the largest field on the row by a wide margin, and the switcher needs only `locale` and `urlKey`.

## Related Resources

- [Get a Single CMS Page Translation by ID](/api/rest-api/shop/cms-pages/get-page-translation) — one row on its own
- [List CMS Pages](/api/rest-api/shop/cms-pages/list-pages) — the channel-scoped pages, with the current locale's translation already embedded
- [CMS Pages overview](/api/rest-api/shop/cms-pages/) — how the two resources differ
- [List CMS Page Translations](/api/graphql-api/shop/queries/get-page-translations) — the GraphQL equivalent, cursor-paginated
- [Admin CMS Pages](/api/rest-api/admin/cms/pages/) — the authoring side
