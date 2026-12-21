---
outline: false
examples:
  - id: resolve-a-storefront-url
    title: Resolve a Storefront URL
    description: A category slug resolves to the category type and its id, which is the row to fetch next.
    request: |
      curl -X GET "http://localhost/api/shop/url-resolver?path=smartphones" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "X-Channel: default" \
        -H "X-Locale: en"
    response: |
      HTTP/1.1 200 OK

      [
        {
          "path": "smartphones",
          "type": "category",
          "entityId": 3,
          "targetPath": null,
          "redirectType": null
        }
      ]
    commonErrors:
      - error: 404 Not Found
        cause: Nothing matches the path - no category or product carries that slug, no URL rewrite names it, or the match is not available on this channel
        solution: Render the storefront's not-found page.
      - error: 422 Unprocessable Content
        cause: The path query parameter is missing or empty
        solution: Send the path the shopper asked for, as ?path=men/shirts.
      - error: 401 Unauthorized
        cause: missing_key - the X-STOREFRONT-KEY header was not sent
        solution: Send the channel's storefront key on every shop request.
      - error: 403 Forbidden
        cause: invalid_key - the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid key for this channel and check the key's IP allow list.
  - id: resolve-a-nested-category-path
    title: Resolve a Storefront URL - a nested category path
    description: A path whose last segment is a category answers a redirect to that segment, so the storefront serves one canonical URL per category.
    request: |
      curl -X GET "http://localhost/api/shop/url-resolver?path=electronics/smartphones" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      [
        {
          "path": "electronics/smartphones",
          "type": "redirect",
          "entityId": null,
          "targetPath": "smartphones",
          "redirectType": 301
        }
      ]
    commonErrors:
      - error: 404 Not Found
        cause: Nothing matches the path - no category or product carries that slug, no URL rewrite names it, or the match is not available on this channel
        solution: Render the storefront's not-found page.
      - error: 422 Unprocessable Content
        cause: The path query parameter is missing or empty
        solution: Send the path the shopper asked for, as ?path=men/shirts.
      - error: 401 Unauthorized
        cause: missing_key - the X-STOREFRONT-KEY header was not sent
        solution: Send the channel's storefront key on every shop request.
      - error: 403 Forbidden
        cause: invalid_key - the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid key for this channel and check the key's IP allow list.
---

# Resolve a Storefront URL

Tells a headless storefront what a path is. Give it the path a shopper asked for, without the domain, and it answers `category`, `product`, `redirect` or `home`, with the id of the row to fetch next or the target of the redirect. It checks the path in the same order the storefront's own catch-all route does, so a client that calls it behaves like the stock storefront.

This is the endpoint that makes pretty URLs possible on a client that has no copy of the catalog. A storefront built on the API cannot know, from `/smartphones` alone, whether that is a category, a product or an old URL somebody still links to — only the store can, and this is the one call that asks it.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/url-resolver` | GET |

## Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `path` | string | Yes | The path, without the domain, for example `men/shirts` or `/nike-shoes`. Leading and trailing slashes are stripped and the value is URL-decoded, so `%2Fnike-shoes%2F` and `nike-shoes` resolve alike. Missing or empty answers `422`. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Accept` | No | `application/json` |
| `X-Channel` | No | The channel to resolve against. It matters: a category or product that exists but is not available on this channel answers `404` rather than resolving. |
| `X-Locale` | No | The locale to resolve against. URL rewrites are stored per locale, so a redirect that exists in one locale is not found in another. |
| `X-Currency` | No | Declared on the operation, but nothing in the resolution reads the currency. |

No customer token: the answer is the same for a guest and a signed-in shopper.

## Response Fields

A single-entry array. Null fields are kept, so all five keys are present on every answer.

| Field | Type | Description |
|-------|------|-------------|
| `path` | string | The path that was resolved, after the leading and trailing slashes were stripped. Echoes what you sent, not where it leads. |
| `type` | string | What the path is: `category`, `product`, `redirect` or `home`. |
| `entityId` | integer | The category or product id, for those two types. `null` for `redirect` and `home`. |
| `targetPath` | string | Where to redirect, for `redirect`. `null` otherwise. It is a storefront path, not a URL — prefix it with your own origin. |
| `redirectType` | integer | The HTTP status to answer the browser with, `301` or `302`. `null` unless `type` is `redirect`. A redirect the store generated itself, such as the one for a renamed product, is always `301`. |

## Resolution Order

The path is trimmed of slashes and URL-decoded, then checked in this order. The first match wins.

1. **Is it a slug at all?** A path made of anything outside letters, numbers, marks, `_`, `-` and `/` separators cannot be a storefront slug, and answers `type: "home"` with `200`. Letters here include Chinese, Japanese, Arabic, Hebrew, Devanagari and Cyrillic, so a non-Latin slug is resolved normally.
2. **A category slug** — answers `category` with the category id. A category whose slug matches but which is **not available on this channel** answers `404` instead of falling through.
3. **A product URL key** — answers `product` with the product id, but only for a product that has a URL key, is marked visible individually, is enabled and is available on this channel. A product that fails any of those answers `404`. If the store holds a URL rewrite for this exact path in this locale, the answer is a `redirect` to the new path instead, which is how a renamed product keeps its old links working.
4. **The last segment of a nested path** — for a path containing `/`, if the final segment is a category available on this channel, the answer is a `redirect` to that segment with `301`. This is what collapses `electronics/smartphones` onto the canonical `smartphones`.
5. **A URL rewrite** — any rewrite whose request path is this path, in this locale, answers a `redirect` to its target with its own status. This step is not restricted by entity type, so it covers the rewrites the store writes when a product, a category or a CMS page is renamed, as well as the ones an administrator adds by hand.
6. **Nothing matched** — `404`, with `Nothing matches this path.` as the detail.

Two consequences are worth planning for.

- **A CMS page is not a type this endpoint returns.** There is no `page` answer: a live CMS page's URL key resolves to nothing here and answers `404`. Read CMS pages from `/api/shop/pages` by their URL key, and let a `404` from the resolver fall through to that lookup before you render a not-found page. A CMS page that has been *renamed* is different — its old path is a stored rewrite, so step 5 answers a `301` to the new URL key.
- **`home` is not an error.** It is what a path that could never be a slug resolves to, and the stock storefront renders the home page for it.

## Catch-all Routing

A headless storefront maps one dynamic route — Next.js `app/[...slug]`, Nuxt `[...slug].vue`, a Vue Router wildcard — onto this endpoint, and resolves before it renders:

1. The shopper asks for `/electronics/smartphones`. Hand the path, without the leading slash, to `GET /api/shop/url-resolver?path=electronics/smartphones`.
2. Switch on `type`:
   - `category` — fetch `/api/shop/categories/3` with the returned `entityId` and render the listing. [List Categories and Get One by ID](/api/rest-api/shop/categories/get-categories) and [List Products with Search, Filters, Sorting and Pagination](/api/rest-api/shop/products/get-products) take it from there.
   - `product` — fetch `/api/shop/products/2` with the returned `entityId` and render the product page.
   - `redirect` — answer the browser with `redirectType` and `Location: /` + `targetPath`. Do not render; let the new URL resolve on its own request.
   - `home` — render the home page.
3. On `404`, try the CMS page lookup, then render the not-found page.
4. On `422`, the route handler sent an empty path — resolve the site root without calling the endpoint.

Two notes on using it well. Resolve **server-side** where your framework allows it, so a redirect is a real HTTP redirect rather than a client-side hop. And cache the answer per path, channel and locale: the mapping only changes when the catalog or a rewrite changes, and a storefront otherwise makes this call on every navigation.

## Error Responses

The operation declares these statuses:

| Status | `error` | Meaning |
|--------|---------|---------|
| `200` | — | What the path is. Includes `type: "home"`. |
| `401` | `missing_key` | The `X-STOREFRONT-KEY` header is missing. |
| `403` | `invalid_key` | The storefront key is invalid or inactive, or not allowed from this IP address. |
| `404` | — | Nothing matches the path. |
| `422` | — | The `path` parameter is missing or empty. |

```json
{ "detail": "Nothing matches this path.", "status": 404 }
```

Sending an `X-Channel` code the store does not have is answered by the header middleware with `400` and `"error": "invalid_channel"`. The operation does not declare that status, but every shop route can return it.

## Related Resources

- [Get Hierarchical Category Tree Structure](/api/rest-api/shop/categories/get-category-tree) — the navigation a resolved category sits in
- [List Categories and Get One by ID](/api/rest-api/shop/categories/get-categories) — what to render once `type` is `category`
- [Get a Single Product by ID](/api/rest-api/shop/products/get-product) — what to render once `type` is `product`
- [Get the Public Store Settings of the Current Channel](/api/rest-api/shop/store-config/) — the listing and layout defaults the resolved page is drawn with
- [Status Codes](/api/errors) — the error body shape
- [Authentication](/api/rest-api/authentication) — the storefront key model
