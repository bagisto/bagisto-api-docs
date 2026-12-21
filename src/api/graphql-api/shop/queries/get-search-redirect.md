---
outline: false
examples:
  - id: get-search-redirect
    title: Get the Redirect of a Search Term
    description: Look up the redirect URL an admin set on a search term, skipping the "did you mean" lookup.
    query: |
      query searchRedirect($query: String!, $suggest: Boolean) {
        searchRedirect(query: $query, suggest: $suggest) {
          query
          redirectUrl
          suggestion
        }
      }
    variables: |
      {
        "query": "summer sale",
        "suggest": false
      }
    response: |
      {
        "data": {
          "searchRedirect": {
            "query": "summer sale",
            "redirectUrl": "https://shop.example.com/summer-sale",
            "suggestion": null
          }
        }
      }
    commonErrors:
      - error: The search query is required.
        cause: The query argument was empty or contained only whitespace
        solution: Send the term the shopper typed

  - id: get-search-redirect-suggestion
    title: Get the Did-You-Mean Suggestion of a Misspelled Term
    description: A term with no redirect configured returns a null redirect and the search engine's suggestion.
    query: |
      query searchRedirect($query: String!) {
        searchRedirect(query: $query) {
          query
          redirectUrl
          suggestion
        }
      }
    variables: |
      {
        "query": "snekers"
      }
    response: |
      {
        "data": {
          "searchRedirect": {
            "query": "snekers",
            "redirectUrl": null,
            "suggestion": "sneakers"
          }
        }
      }
---

# Get the Redirect of a Search Term

## About

The `searchRedirect` query answers two questions a storefront asks **before** it runs a search:

- **Should this term redirect somewhere instead of showing results?** An admin can attach a redirect URL to a search term in *Marketing → Search Terms*, for the current channel and locale. When the term matches, `redirectUrl` is that URL and the storefront sends the shopper there rather than rendering a result page. Otherwise it is `null`.
- **Did the shopper mean something else?** `suggestion` is the "did you mean" term of the storefront search engine, or `null` when the engine has none, or when the lookup is skipped.

Call it first, act on `redirectUrl` when it is set, and otherwise go on to [Search Products](/api/graphql-api/shop/queries/search-products).

## Authentication

This query needs only the storefront key — no customer token:

```
X-STOREFRONT-KEY: <storefrontKey>
```

See the [Authentication](/api/graphql-api/authentication) page.

## Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `query` | `String!` | ✅ Yes | The search term. An empty or whitespace-only term is an error. |
| `suggest` | `Boolean` | ❌ No | Pass `false` to skip the "did you mean" lookup; `suggestion` is then `null`. Defaults to performing the lookup. |

`suggest` is a real `Boolean` here. The REST counterpart takes the string `0` or `1` on the query string, so a client moving between the two surfaces has to change the value as well as the name of the transport.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | IRI identifier of the lookup result. |
| `query` | `String` | The term that was looked up, echoed back. |
| `redirectUrl` | `String` | The redirect URL configured for the term on this channel and locale, or `null` when none is set. |
| `suggestion` | `String` | The search engine's "did you mean" term, or `null` when it has none or the lookup was skipped. |

The lookup is **channel- and locale-scoped**: the same term can redirect on one channel and not on another, so send `X-Channel` and `X-Locale` to match the storefront the shopper is on.

A failing suggestion engine is not an error. When the search engine cannot produce a suggestion, the query still succeeds and `suggestion` comes back `null`, so the search page is never blocked by it.

## Error Handling

### Missing Search Term

```json
{
  "errors": [
    {
      "message": "The search query is required.",
      "path": ["searchRedirect"]
    }
  ]
}
```

## Related Resources

- [Search Products](/api/graphql-api/shop/queries/search-products) — run the search when no redirect is configured
- [Get Products](/api/graphql-api/shop/queries/get-products) — the catalog listing a search result page falls back to
- [Search Products by Image](/api/graphql-api/shop/mutations/create-image-search) — the image-based entry point to the same search
