---
outline: false
examples:
  - id: search-redirect-configured
    title: Get the Redirect of a Search Term
    description: A term that a merchant has given a redirect URL in Marketing > Search Terms. The storefront sends the shopper to `redirectUrl` instead of rendering results.
    request: |
      curl -X GET "http://localhost/api/shop/search-redirect?query=summer+sale" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      [
        {
          "query": "summer sale",
          "redirectUrl": "https://shop.example.com/summer-sale",
          "suggestion": null
        }
      ]
    commonErrors:
      - error: 422 Unprocessable Content
        cause: "The search query is required. — no `query` parameter, or a value that is empty or only whitespace"
        solution: Send the term as ?query=<term>, URL-encoded.
      - error: 401 Unauthorized
        cause: missing_key — no X-STOREFRONT-KEY header was sent
        solution: Send the storefront API key of the channel.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid X-STOREFRONT-KEY for this channel.

  - id: search-redirect-none
    title: A Term With No Redirect
    description: A term with no redirect configured answers `200` with `redirectUrl` as null — never a `404`. Here the search engine also offers a "did you mean" term.
    request: |
      curl -X GET "http://localhost/api/shop/search-redirect?query=hoodi" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      [
        {
          "query": "hoodi",
          "redirectUrl": null,
          "suggestion": "hoodie"
        }
      ]

  - id: search-redirect-no-suggestion
    title: Skip the "Did You Mean" Lookup
    description: Send `suggest=0` to look up the redirect only. `suggestion` comes back null without the search engine being asked.
    request: |
      curl -X GET "http://localhost/api/shop/search-redirect?query=hoodi&suggest=0" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      [
        {
          "query": "hoodi",
          "redirectUrl": null,
          "suggestion": null
        }
      ]

---

# Get the Redirect of a Search Term

Answers two questions about a search term before any results are fetched: has a merchant pointed this term somewhere, and does the search engine think the shopper meant something else. A term configured in **Marketing > Search Terms** with a redirect URL for the current channel and locale is meant to bypass the results page entirely — searching for "summer sale" lands on the campaign page, not on a grid.

A storefront calls this with the raw term and then either follows `redirectUrl` or carries on to [Search Products](/api/rest-api/shop/products/search-product). Core's own search page does exactly this lookup before it renders anything, so a client that skips it loses a merchandising feature the merchant has already configured in the admin panel.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/search-redirect` | GET |

## Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `query` | string | Yes | The search term, exactly as the shopper typed it. Missing, empty or whitespace-only answers `422`. |
| `suggest` | string | No | Send `0` to skip the "did you mean" lookup; `suggestion` is then null. Any other value, and omitting it, asks the search engine. |

The spec declares `suggest` as `0` or `1`. The provider treats `0` and `false` as off and everything else — including `1`, a typo, or an empty value — as on, so send `0` when you mean off rather than relying on a falsy-looking value.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `X-Channel` | No | Channel whose search terms are read. A term is configured per channel, so this changes the answer. |
| `X-Locale` | No | Locale whose search terms are read. A term is configured per locale as well, so this changes the answer too. |
| `Accept` | No | `application/json` |

No customer token. The endpoint takes the storefront key only.

## Response Fields

`200 OK` with a **list of one entry**, matching the single-resource convention the other storefront endpoints use. Null values are kept rather than stripped, so all three keys are present on every answer. Pagination is disabled on this operation, so no pagination headers are emitted.

| Field | Type | Description |
|-------|------|-------------|
| `query` | string | The term as it was sent, echoed back. |
| `redirectUrl` | string / null | The redirect URL set on the search term for this channel and locale, or null when the term has none. |
| `suggestion` | string / null | The "did you mean" term from the storefront search engine, or null. |

## When the Term Has No Redirect

A term with nothing configured is not an error. The endpoint answers `200` with `redirectUrl: null`, and so does a term the merchant has never recorded at all — there is no `404` on this operation and no distinction between "unknown term" and "known term with no redirect". A redirect configured as an empty string is normalised to null as well.

## How the Term Is Matched

The lookup is an exact match on the stored term, scoped to the current channel id and the current locale. Nothing is normalised in PHP first: the value is passed through as sent, so

- surrounding whitespace is part of the term — `?query=%20summer+sale` does not match the term `summer sale`, although a whitespace-only value is rejected with `422`;
- no stemming, no partial matching and no fuzzy matching are applied — "summer sales" is a different term from "summer sale";
- case-folding is left to the database collation, so whether `Summer Sale` matches `summer sale` depends on the store's database rather than on the API. Send the term as typed and let the merchant configure the casing they want.

## Where the Suggestion Comes From

`suggestion` is produced by the storefront search engine, which is selected in the admin panel under the search-engine settings (`search_engines.general.settings.enabled` and `search_engines.general.settings.engine`), and it is **not** an API feature of its own:

| Engine | `suggestion` |
|--------|--------------|
| Database | Always null. The database engine does not implement suggestions. |
| Elasticsearch | A single term suggestion over indexed product names, or null when the engine offers none. |

If the engine throws while answering, the error is logged server-side and `suggestion` comes back null — the redirect lookup still succeeds. So a null `suggestion` means "nothing to offer", never "the call failed", and a store on the database engine can save the lookup by always sending `suggest=0`.

## The Storefront Search Flow

1. The shopper submits a term.
2. Call `GET /api/shop/search-redirect?query=<term>` with the channel and locale headers the rest of the session uses.
3. If `redirectUrl` is set, navigate there and **render no results** — the merchant has decided this term is a destination, not a query.
4. Otherwise call `GET /api/shop/products?query=<term>` for the results.
5. If the results are thin and `suggestion` is set, offer "did you mean `<suggestion>`" and search again with that term when the shopper takes it.

Step 2 can run in parallel with step 4 to save a round trip, as long as the client discards the results it has already started fetching when a redirect comes back. Calling it after the results are on screen defeats the point: the shopper has already seen the page the merchant wanted to skip.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `401` | `missing_key` — no `X-STOREFRONT-KEY` header. |
| `403` | `invalid_key` — the storefront key is invalid or inactive, or not allowed from this IP address. |
| `422` | The search term is missing, empty, or only whitespace. |

The `422` is a problem document whose `detail` is the translated message. Its `title` reads `Bad Request` even though the status is `422`, so key the client's handling on `status`, not on `title`:

```json
{
  "type": "/errors/422",
  "title": "Bad Request",
  "status": 422,
  "detail": "The search query is required."
}
```

## Related Resources

- [Search Products](/api/rest-api/shop/products/search-product) — the search this call runs before
- [List Products with Search, Filters, Sorting and Pagination](/api/rest-api/shop/products/get-products) — the same listing endpoint without a term
- [Search Products by Image](/api/rest-api/shop/search/) — image upload that produces the keywords to search with
- [Get the Redirect of a Search Term](/api/graphql-api/shop/queries/get-search-redirect) — the GraphQL query, which takes `suggest` as a boolean
