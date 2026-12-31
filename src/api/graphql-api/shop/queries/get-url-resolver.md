---
outline: false
apiType: graphql
examples:
  - id: resolve-a-category
    title: Resolve a Storefront URL
    description: A category slug resolves to the category type and its id, which is the row to fetch next.
    query: |
      query urlResolver($path: String!) {
        urlResolver(path: $path) {
          path
          type
          entityId
          targetPath
          redirectType
        }
      }
    variables: |
      {
        "path": "smartphones"
      }
    response: |
      {
        "data": {
          "urlResolver": {
            "path": "smartphones",
            "type": "category",
            "entityId": 3,
            "targetPath": null,
            "redirectType": null
          }
        }
      }
  - id: resolve-a-redirect
    title: Resolve a Storefront URL - a nested category path
    description: A path whose last segment is a category answers a redirect to that segment, so the storefront serves one canonical URL per category.
    query: |
      query urlResolver($path: String!) {
        urlResolver(path: $path) {
          path
          type
          targetPath
          redirectType
        }
      }
    variables: |
      {
        "path": "electronics/smartphones"
      }
    response: |
      {
        "data": {
          "urlResolver": {
            "path": "electronics/smartphones",
            "type": "redirect",
            "targetPath": "smartphones",
            "redirectType": 301
          }
        }
      }
    commonErrors:
      - error: Not found entry in errors[]
        cause: Nothing matches the path - no category or product carries that slug, no URL rewrite names it, or the match is not available on this channel
        solution: Render the storefront's not-found page.
      - error: 401 Unauthorized
        cause: missing_key - the X-STOREFRONT-KEY header was not sent
        solution: Send the channel's storefront key on every shop request.
---

# Resolve a Storefront URL

Tells a headless storefront what a path is. Give it the path a shopper asked for, without the domain, and it answers `category`, `product`, `redirect` or `home`, with the id of the row to fetch next or the target to redirect to.

The REST equivalent is [`GET /api/shop/url-resolver`](/api/rest-api/shop/url-resolver/), which carries the full resolution rules. Both resolve a path the same way.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `urlResolver(path: String!)` | Query | Resolve a storefront path to a category, a product or a redirect |

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `path` | `String!` | Yes | The path, without the domain, for example `men/shirts` or `/nike-shoes`. Leading and trailing slashes are stripped and the value is URL-decoded. |

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `X-Channel` | No | The channel to resolve against. A category or product that exists but is not available on this channel is not found |
| `X-Locale` | No | The locale to resolve against. URL rewrites are stored per locale |

## Response Fields

`urlResolver` returns one object.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | Identifier of the resolution |
| `path` | `String` | The path that was resolved, after the slashes were stripped. It echoes what you sent, not where it leads |
| `type` | `String` | What the path is: `category`, `product`, `redirect` or `home` |
| `entityId` | `Int` | The category or product id, for those two types. `null` for `redirect` and `home` |
| `targetPath` | `String` | Where to redirect, for `redirect`. It is a storefront path, not a URL — prefix it with your own origin |
| `redirectType` | `Int` | The HTTP status to answer the browser with, `301` or `302`. `null` unless `type` is `redirect` |

## Resolution Order

The path is trimmed of slashes and URL-decoded, then checked in this order. The first match wins.

1. A path that could never be a storefront slug answers `type: "home"`.
2. A category slug answers `category`. A category that is not available on this channel is not found.
3. A product URL key answers `product`, but only for a visible, enabled product available on this channel.
4. For a path containing `/`, a final segment that is a category available on this channel answers a `redirect` to that segment with `301`.
5. A URL rewrite whose request path is this path, in this locale, answers a `redirect` to its target with its own status.
6. Nothing matched is a not-found entry in `errors[]`.

A CMS page is not a type this query returns. Read CMS pages by their URL key from the [CMS pages](/api/graphql-api/shop/cms-pages/) query.

## Error Responses

| Condition | Result |
|-----------|--------|
| Nothing matches the path | A not-found entry in `errors[]`, and `null` for `urlResolver` |
| The storefront key is missing | `401` with `error: missing_key` |
| The storefront key is invalid | `403` with `error: invalid_key` |

## Related Resources

- [REST: Resolve a Storefront URL](/api/rest-api/shop/url-resolver/)
- [List Products](/api/graphql-api/shop/queries/get-products)
- [Get a Single Active Category](/api/graphql-api/shop/queries/get-category)
