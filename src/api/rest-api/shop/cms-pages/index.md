---
outline: false
apiType: rest
---

# CMS Pages

CMS pages are a store's static content pages — About Us, Privacy Policy, delivery information, a campaign landing page. A page itself carries almost nothing: a layout and its timestamps. Everything a shopper reads — the title, the HTML body, the SEO meta fields and the URL key the page is reached by — lives on a **translation**, one per locale.

These four operations are the **public read side** of the admin CMS endpoints under `/api/admin/cms/pages`. Pages are authored in the admin panel; nothing here creates, edits or deletes one. All four need the storefront key and no customer token.

## Operations in this menu

| Operation | Method & Path | Description |
|-----------|---------------|-------------|
| [List CMS Pages](/api/rest-api/shop/cms-pages/list-pages) | `GET /api/shop/pages` | The current channel's pages, each with its current-locale translation embedded. Filter by `url_key`. |
| [Get a Single CMS Page by ID](/api/rest-api/shop/cms-pages/get-page) | `GET /api/shop/pages/{id}` | One page of the current channel, with its current-locale translation embedded. |
| [List CMS Page Translations](/api/rest-api/shop/cms-pages/list-page-translations) | `GET /api/shop/page-translations` | The raw translation rows — one per page and locale, every locale at once. |
| [Get a Single CMS Page Translation by ID](/api/rest-api/shop/cms-pages/get-page-translation) | `GET /api/shop/page-translations/{id}` | One translation row by its own ID. |

## Two resources, not one

The pages endpoints and the page-translations endpoints read the same two tables from opposite ends, and they do not behave alike.

| | `/pages` | `/page-translations` |
|---|----------|----------------------|
| Returns | A page with **one** translation embedded as `translation` | One row **per page and locale** |
| Locale | The resolved request locale | All locales; the request locale is ignored |
| Channel | Only pages assigned to the current channel | Not channel-scoped — rows of pages this channel does not publish are returned too |
| Filtering | `url_key` | None |
| Pagination headers | Not emitted | `X-Total-Count`, `X-Page`, `X-Per-Page`, `X-Total-Pages` |

Render a page from `/pages`. Reach for `/page-translations` only when a client needs the *other* locales of a page — a language switcher that links to each locale's own URL key, or a prefetch of static content for an offline shell. Because the translation listing takes no filters and is not channel-scoped, a client that uses it has to match `cmsPageId` and `locale` itself.

## Locale selection

A page's embedded `translation` is chosen per request, and **the header is the only control** — neither pages operation declares or reads a `locale` query parameter.

1. `X-Locale`, when the code it carries is one of the locales enabled on the current channel.
2. The channel's default locale, when `X-Locale` is absent or names a locale the channel does not have enabled.

The page's own `translation` is then the row for that locale; when the page has none, the provider falls back to the page's **first stored translation** rather than to a configured fallback locale. `translation.locale` always states which locale the content actually came from, so read it rather than assuming the requested one.

`X-Channel` decides which pages exist at all — see below. `X-Currency` changes nothing on these operations; CMS pages carry no prices.

## Channel scope

Both pages operations are limited to the pages assigned to the current channel. A page published only on another channel is absent from the listing and answers `404` on `GET /api/shop/pages/{id}`, including when the `url_key` filter names it exactly. The translation endpoints apply no such limit.

## Routing a slug to a page

A storefront route is built from the `url_key`, not from the numeric id. Two options:

- `GET /api/shop/pages?url_key=about-us` — the listing filtered to pages that carry that URL key on **any** of their translations. A match returns a one-entry array; no match returns `[]`, not a `404`.
- `GET /api/shop/url-resolver` — the generic slug resolver, which reports what kind of entity a path belongs to before the client fetches it.

Bagisto's own Blade storefront serves these pages at `/page/{slug}`, so a headless storefront that mirrors those URLs stays link-compatible with the store's existing content.

## HTML content is raw

`htmlContent` is the page body exactly as the store's staff authored it in the admin panel — raw HTML, neither escaped nor sanitized on the way out. Put it through the same sanitizer the client uses for any other CMS body before injecting it into the DOM, and leave it out of list views where only the title and URL key are needed; a body is several times the size of the rest of the row.

## Related Resources

- [Admin CMS Pages](/api/rest-api/admin/cms/pages/) — the authoring side: list, create, update, delete and export
- [Get a CMS Page by ID or URL Key](/api/graphql-api/shop/queries/get-page) — the GraphQL equivalent, which also returns every locale in one call
- [List Storefront Sections](/api/rest-api/shop/sections/list) — the other storefront content surface
- [Authentication](/api/rest-api/authentication) — obtaining and sending the storefront key
