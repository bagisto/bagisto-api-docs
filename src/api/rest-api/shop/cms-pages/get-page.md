---
outline: false
examples:
  - id: get-page
    title: Get a Single CMS Page by ID
    description: One CMS page of the current channel, with the translation for the resolved locale embedded.
    request: |
      curl -X GET "http://localhost/api/shop/pages/152" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      {
        "id": "/api/shop/pages/152",
        "_id": 152,
        "layout": null,
        "createdAt": "2026-06-23T12:21:16+05:30",
        "updatedAt": "2026-06-23T12:21:16+05:30",
        "translation": {
          "id": "/api/shop/page-translations/297",
          "_id": 297,
          "pageTitle": "About testing (Updated)",
          "urlKey": "testing",
          "htmlContent": "<h1>About Us</h1>",
          "metaTitle": "About Us",
          "metaDescription": "Learn more about our company.",
          "metaKeywords": "about,us,company",
          "locale": "en",
          "cmsPageId": "152"
        }
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: missing_key — no X-STOREFRONT-KEY header was sent
        solution: Send the storefront key of the channel you are reading.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Use a valid, active key for this channel and check its IP allow list.
      - error: 404 Not Found
        cause: No page with this id is published on the current channel — it does not exist, it was deleted, or it belongs to another channel only
        solution: Take the id from GET /api/shop/pages (the numeric `_id`), and confirm the channel in X-Channel publishes the page.
  - id: get-page-localized
    title: Get a CMS Page in a Specific Locale
    description: The same page read with X-Locale. The embedded translation follows the header when the channel has that locale enabled, and translation.locale reports what was actually served.
    request: |
      curl -X GET "http://localhost/api/shop/pages/152" \
        -H "Accept: application/json" \
        -H "X-Locale: en" \
        -H "X-Channel: default" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      {
        "id": "/api/shop/pages/152",
        "_id": 152,
        "layout": null,
        "createdAt": "2026-06-23T12:21:16+05:30",
        "updatedAt": "2026-06-23T12:21:16+05:30",
        "translation": {
          "id": "/api/shop/page-translations/297",
          "_id": 297,
          "pageTitle": "About testing (Updated)",
          "urlKey": "testing",
          "htmlContent": "<h1>About Us</h1>",
          "metaTitle": "About Us",
          "metaDescription": "Learn more about our company.",
          "metaKeywords": "about,us,company",
          "locale": "en",
          "cmsPageId": "152"
        }
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: missing_key — no X-STOREFRONT-KEY header was sent
        solution: Send the storefront key of the channel you are reading.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Use a valid, active key for this channel and check its IP allow list.
      - error: 404 Not Found
        cause: No page with this id is published on the current channel
        solution: Check the id and the channel; a page assigned only to another channel answers 404 here.
---

# Get a Single CMS Page by ID

One static content page of the current channel, with the translation for the resolved locale embedded as `translation`. The object is identical to a row of [List CMS Pages](/api/rest-api/shop/cms-pages/list-pages), returned on its own rather than inside an array.

Use it when a client already holds a page id — from the listing, or from a stored reference — and wants the body for a given locale. When all it has is a slug, filter the listing with `?url_key=` instead; there is no URL-key form of this path.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/pages/{id}` | GET |

## Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | Yes | Page ID. The specification types it as a string; in practice it is the numeric `_id` from the listing. The IRI form accepted by the GraphQL `page` query is not accepted in the path. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key (`pk_storefront_…`) |
| `Accept` | No | `application/json` |
| `X-Locale` | No | Which locale the embedded `translation` is returned in. Honoured only when the channel has that locale enabled; otherwise the channel's default locale is used. |
| `X-Channel` | No | Which channel the page must be published on. Defaults to the current channel. |
| `X-Currency` | No | Declared on the operation but changes nothing here — a CMS page carries no prices. |

The operation declares no query parameters, and the provider reads none: the locale and the channel are selected by header only.

## Response Fields

`200 OK`, one page object.

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | IRI of the page, e.g. `/api/shop/pages/152`. |
| `_id` | integer | Numeric page id. |
| `layout` | string \| null | Layout template name the admin assigned. `null` when none is set. |
| `createdAt` | string | ISO 8601. |
| `updatedAt` | string | ISO 8601. |
| `translation` | object \| null | The content for the resolved locale. `null` only when the page has no translation at all. |

### Embedded `translation`

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | IRI of the translation row, e.g. `/api/shop/page-translations/297`. |
| `_id` | integer | Numeric translation id — the value to send to [Get a Single CMS Page Translation by ID](/api/rest-api/shop/cms-pages/get-page-translation). |
| `pageTitle` | string | Translated page title. |
| `urlKey` | string | The slug this locale's page is reached by. |
| `htmlContent` | string \| null | The page body as raw HTML, exactly as authored in the admin panel. The column is nullable. |
| `metaTitle` | string \| null | SEO meta title. |
| `metaDescription` | string \| null | SEO meta description. |
| `metaKeywords` | string \| null | SEO meta keywords. |
| `locale` | string | The locale this content was actually taken from. |
| `cmsPageId` | string | The owning page's id, as a **string** here. The `/page-translations` endpoints return the same value as an integer. |

Only one translation comes back. To read the page in every language — for a language switcher, say — use [List CMS Page Translations](/api/rest-api/shop/cms-pages/list-page-translations) and match on `cmsPageId`, or the GraphQL `page` query, whose `translations` connection returns them all in one call.

## Which Translation Comes Back

Resolved per request, in this order:

1. The row for the locale resolved from `X-Locale`, or from the channel's default locale when the header is absent or names a locale the channel does not have enabled.
2. Otherwise the page's **first stored translation** — not the application's configured fallback locale, which is what the GraphQL documentation describes for its own resolver.

`translation.locale` always states which locale the content came from, so compare it against what you asked for before showing the body as being in the shopper's language.

## Channel Scope

The lookup runs against the pages assigned to the current channel. A page that exists but is published only elsewhere is **not found**, not hidden: the response is `404`, the same answer an unknown or deleted id gets. A `404` here therefore does not prove the page is gone — check the channel before concluding that.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `401` | `missing_key` | No `X-STOREFRONT-KEY` header. The body also names `header_name` and `key_type`. |
| `403` | `invalid_key` | The key is invalid or inactive, or not allowed from this IP address. |
| `404` | — | No page with this id is published on the current channel. |

The `404` is a problem document rather than the storefront-key error shape:

```json
{
  "type": "/errors/404",
  "title": "Not Found",
  "status": 404,
  "detail": "Not Found"
}
```

The provider simply finds nothing for an id outside the current channel, and the framework turns that into the document above, so `detail` is the generic `Not Found` rather than a message naming CMS pages. The specification describes `detail` as the translated message naming what failed, which is accurate for operations that raise their own error but not for this one.

## Related Resources

- [List CMS Pages](/api/rest-api/shop/cms-pages/list-pages) — the same object per page, and the `url_key` filter that resolves a slug
- [Get a Single CMS Page Translation by ID](/api/rest-api/shop/cms-pages/get-page-translation) — the embedded translation read on its own
- [CMS Pages overview](/api/rest-api/shop/cms-pages/) — locale selection, channel scope and slug routing in one place
- [Get a CMS Page by ID or URL Key](/api/graphql-api/shop/queries/get-page) — the GraphQL equivalent, which also looks a page up by slug
- [Admin CMS Pages](/api/rest-api/admin/cms/pages/) — the authoring side
