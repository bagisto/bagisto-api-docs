---
outline: false
examples:
  - id: gql
    title: Create a Search Term
    description: Manually create a search term with an optional redirect URL for a channel and locale — the Search & SEO → Search Terms create form.
    query: |
      mutation CreateAdminMarketingSearchTerm($input: createAdminMarketingSearchTermInput!) {
        createAdminMarketingSearchTerm(input: $input) {
          adminMarketingSearchTerm {
            id
            _id
            term
            results
            uses
            redirectUrl
            displayInSuggestedTerms
            channel {
              id
              _id
              code
              name
            }
            locale
            createdAt
            updatedAt
          }
        }
      }
    variables: |
      {
        "input": {
          "term": "red shirt",
          "redirectUrl": "https://example.com/shirts",
          "channelId": 1,
          "locale": "en"
        }
      }
    response: |
      {
        "data": {
          "createAdminMarketingSearchTerm": {
            "adminMarketingSearchTerm": {
              "id": "/api/admin/marketing/search-terms/107",
              "_id": 107,
              "term": "red shirt",
              "results": 0,
              "uses": 0,
              "redirectUrl": "https://example.com/shirts",
              "displayInSuggestedTerms": false,
              "channel": {
                "id": "/api/admin_marketing_channel_refs/1",
                "_id": 1,
                "code": "default",
                "name": "Default"
              },
              "locale": "en",
              "createdAt": "2026-06-03T13:14:05+05:30",
              "updatedAt": "2026-06-03T13:14:05+05:30"
            }
          }
        }
      }
---

# Create a Search Term

Creates a search term by hand — the **Create** action on the admin **Marketing → Search & SEO → Search Terms** screen. The usual way a term appears is a customer searching for it; this mutation is for seeding a term so a `redirectUrl` can be attached to it before anyone searches.

New here? Read the [Search Terms overview](/api/graphql-api/admin/marketing/search-seo/search-terms/) for what a search term records and how its fields behave.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `createAdminMarketingSearchTerm(input:)` | Mutation | Create a search term |

## Input fields

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `term` | `String` | yes | The search phrase. |
| `channelId` | `Int` | yes | The channel the term belongs to. Must be an existing channel id. |
| `locale` | `String` | yes | The locale code, e.g. `en`. Must be an existing locale code. |
| `redirectUrl` | `String` | no | A `http` or `https` URL to redirect this search to. Anything else is refused. |
| `clientMutationId` | `String` | no | Echoed back unchanged. |

All three required fields are declared nullable in the schema (`String` / `Int`, not `String!` / `Int!`) because the same input backs the REST body; the processor validates them and refuses a missing one with `422`.

`results`, `uses` and `displayInSuggestedTerms` cannot be set. Storefront search records the first two, and the third is derived — a newly created term starts at `0`, `0` and `false`.

## Payload

The payload answers under **`adminMarketingSearchTerm`** — the whole `AdminMarketingSearchTerm` type, the same shape [Get a Search Term](./search-terms-detail.md) returns.

| Field | Type | Meaning |
|-------|------|---------|
| `id` | `ID!` | Resource IRI — `/api/admin/marketing/search-terms/{id}`. |
| `_id` | `Int!` | The term row id. |
| `term` | `String!` | The search phrase. |
| `results` | `Int!` | How many products the phrase last matched. `0` on a new term. |
| `uses` | `Int!` | How often it has been searched. `0` on a new term. |
| `redirectUrl` | `String` | The redirect target, or `null`. |
| `displayInSuggestedTerms` | `Boolean!` | Whether the term is offered as a search suggestion. |
| `channel` | `AdminMarketingChannelRef` | The channel, as an object — sub-select `{ id _id code name }`. It is **not** a scalar `channelId` on the way out, even though the input takes one. |
| `locale` | `String!` | The locale code. |
| `createdAt` / `updatedAt` | `String` | Timestamps. |

## Errors

| Condition | Result |
|-----------|--------|
| `term`, `channelId` or `locale` missing | validation entry in `errors[]`; over REST this is `422` |
| `channelId` is not an existing channel | validation entry in `errors[]` |
| `locale` is not an existing locale code | validation entry in `errors[]` |
| `redirectUrl` is not a `http`/`https` URL | validation entry in `errors[]` |
| The role lacks `marketing.search_seo.search_terms.create` | permission entry in `errors[]` |

A duplicate term is **not** refused: the same phrase may exist more than once for a channel and locale, and the storefront counters attach to whichever row search matches.

## Events

`marketing.search_seo.search_terms.create.before` and `marketing.search_seo.search_terms.create.after` fire around the insert, the latter with the created term.

## Permission

`marketing.search_seo.search_terms.create`

## Related

- [List Search Terms](./search-terms-list.md)
- [Get a Search Term](./search-terms-detail.md)
- [Update Search Term](./search-terms-update.md)
- [Delete Search Term](./search-terms-delete.md)
