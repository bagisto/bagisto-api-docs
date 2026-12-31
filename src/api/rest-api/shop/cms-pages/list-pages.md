---
outline: false
examples:
  - id: list-pages
    title: List CMS Pages
    description: The current channel's CMS pages, newest first, each with the translation for the resolved locale embedded.
    request: |
      curl -X GET "http://localhost/api/shop/pages" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      [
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
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: missing_key — no X-STOREFRONT-KEY header was sent
        solution: Send the storefront key of the channel you are reading.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Use a valid, active key for this channel and check its IP allow list.
  - id: list-pages-by-url-key
    title: Find a Page by URL Key
    description: Filter the listing by the slug a storefront route carries. A match returns a one-entry array; an unknown URL key returns an empty array, not a 404.
    request: |
      curl -X GET "http://localhost/api/shop/pages?url_key=testing" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      [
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
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: missing_key — no X-STOREFRONT-KEY header was sent
        solution: Send the storefront key of the channel you are reading.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Use a valid, active key for this channel and check its IP allow list.
---

# List CMS Pages

The static content pages published on the current channel — About Us, Privacy Policy, delivery information and the like — each with the translation for the resolved locale embedded as `translation`. The response is a **bare JSON array**, newest page first.

This is the call a headless storefront makes to build a content index, and, with `?url_key=`, the call it makes to turn a slug in the URL bar into a page. It is public: the storefront key is the only credential.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/pages` | GET |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key (`pk_storefront_…`) |
| `Accept` | No | `application/json` |
| `X-Locale` | No | Which locale the embedded `translation` is returned in. Honoured only when the channel has that locale enabled; otherwise the channel's default locale is used. |
| `X-Channel` | No | Which channel's pages are listed. Defaults to the current channel. |
| `X-Currency` | No | Declared on the operation but changes nothing here — a CMS page carries no prices. |

## Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `url_key` | string | — | Return only pages that carry this URL key on **any** of their translations. |
| `page` | integer | `1` | Page number, 1-based. |
| `per_page` | integer | `10` | Declared by the specification, but **not read by this operation** — see below. |

### `itemsPerPage`, not `per_page`

The specification declares `per_page` on this operation, because every storefront collection is generated with the configured items-per-page parameter. The provider behind this one does its own slicing and reads **`itemsPerPage`** from the query string instead (`src/State/PageProvider.php:101`), so `?per_page=5` leaves the page size at the default 10 and `?itemsPerPage=5` is what changes it. The value is clamped to between 1 and 100.

This is a mismatch between the generated specification and the code; the code is what answers the request. `page` is read by the same provider and behaves as declared.

### No pagination headers

Because the provider returns a plain array rather than a paginator, this operation does **not** emit the `X-Total-Count`, `X-Page`, `X-Per-Page` and `X-Total-Pages` headers that most storefront collections carry. A client that needs to know whether more pages follow has to ask for one more row than it intends to show. `GET /api/shop/page-translations` does emit them.

### Filtering by URL key

`?url_key=about-us` matches the URL key on any translation of the page, not only the one for the resolved locale, which is what makes a slug from one language resolve while the shopper is reading another. The filter does not widen the channel restriction: a page published only on another channel stays absent even when its URL key matches exactly. An unknown URL key returns `[]` with `200`, never a `404`.

The specification declares no `locale`, `channel` or `cms_page_id` query parameter on this operation, and the provider reads none; locale and channel are chosen by header only.

## Response Fields

`200 OK`, a bare array of page objects ordered by `createdAt` descending.

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | IRI of the page, e.g. `/api/shop/pages/152`. |
| `_id` | integer | Numeric page id — the value to send as `{id}` on the single-page endpoint. |
| `layout` | string \| null | Layout template name the admin assigned. `null` when none is set. |
| `createdAt` | string | ISO 8601. |
| `updatedAt` | string | ISO 8601. |
| `translation` | object \| null | The content for the resolved locale. `null` only when the page has no translation at all. |

### Embedded `translation`

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | IRI of the translation row, e.g. `/api/shop/page-translations/297`. |
| `_id` | integer | Numeric translation id. |
| `pageTitle` | string | Translated page title. |
| `urlKey` | string | The slug this locale's page is reached by. |
| `htmlContent` | string \| null | The page body as raw HTML, exactly as authored in the admin panel. The column is nullable. |
| `metaTitle` | string \| null | SEO meta title. |
| `metaDescription` | string \| null | SEO meta description. |
| `metaKeywords` | string \| null | SEO meta keywords. |
| `locale` | string | The locale this content was actually taken from. |
| `cmsPageId` | string | The owning page's id, as a **string** here. The `/page-translations` endpoints return the same value as an integer. |

Null fields are not stripped from this response, so `layout` and the meta fields are present as `null` or `""` rather than omitted.

## Which Translation Comes Back

The embedded `translation` is resolved per request:

1. The row for the locale resolved from `X-Locale`, or from the channel's default locale when the header is absent or names a locale the channel does not have enabled.
2. Otherwise the page's **first stored translation**.

That second step is worth noting: the REST provider formats the response itself and falls back to the first stored row, not to the application's configured fallback locale. A page translated into French and Arabic but not English therefore returns one of those two when English is requested, rather than nothing. Read `translation.locale` to find out which one you were given.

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

No `404` is declared, and none occurs: an empty channel, an unknown `url_key` and a page number past the end all answer `200` with `[]`.

## Best Practices

- **Route on `url_key`, read on `_id`.** Resolve the slug with `?url_key=`, then keep `_id` for any follow-up call; `id` is an IRI, not a number.
- **Send `X-Locale` rather than reading the translation endpoints.** The embedded `translation` already follows the request locale, and one call is cheaper than filtering the whole translation table client-side.
- **Cache per page *and* locale.** A cache keyed on the page id alone serves the wrong language as soon as a second locale is enabled.
- **Sanitize `htmlContent` before rendering.** It is store-authored HTML and is returned raw.
- **Use `itemsPerPage` when you need a smaller page.** `per_page` is accepted by the router and then ignored.

## Related Resources

- [Get a Single CMS Page by ID](/api/rest-api/shop/cms-pages/get-page) — the same object for one page
- [List CMS Page Translations](/api/rest-api/shop/cms-pages/list-page-translations) — every locale of every page
- [CMS Pages overview](/api/rest-api/shop/cms-pages/) — locale selection, channel scope and slug routing in one place
- [List CMS Pages](/api/graphql-api/shop/queries/get-pages) — the GraphQL equivalent
- [Admin CMS Pages](/api/rest-api/admin/cms/pages/) — the authoring side
