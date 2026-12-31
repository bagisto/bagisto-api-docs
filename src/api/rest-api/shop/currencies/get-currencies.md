---
outline: false
examples:
  - id: get-currencies
    title: List Store Currencies
    description: Every currency the store supports, with the details needed to format a price in it.
    request: |
      curl -X GET "http://localhost/api/shop/currencies" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      [
        {
          "id": 1,
          "code": "USD",
          "name": "US Dollar",
          "symbol": "$",
          "decimal": 2,
          "groupSeparator": ",",
          "decimalSeparator": "."
        }
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: missing_key - the X-STOREFRONT-KEY header was not sent
        solution: Send the channel's storefront key on every shop request.
      - error: 403 Forbidden
        cause: invalid_key - the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid key for this channel and check the key's IP allow list.
  - id: get-currency
    title: Get a Currency by ID
    description: One currency by its numeric id.
    request: |
      curl -X GET "http://localhost/api/shop/currencies/1" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
    response: |
      HTTP/1.1 200 OK

      {
        "id": 1,
        "code": "USD",
        "name": "US Dollar",
        "symbol": "$",
        "decimal": 2,
        "groupSeparator": ",",
        "decimalSeparator": "."
      }
    commonErrors:
      - error: 404 Not Found
        cause: No currency has that id
        solution: Read the ids from the list endpoint.
      - error: 401 Unauthorized
        cause: missing_key - the X-STOREFRONT-KEY header was not sent
        solution: Send the channel's storefront key on every shop request.
---

# List Store Currencies and Get One by ID

The currencies the store supports. A client uses them to build a currency switcher and to format a price the way the store formats it.

Both endpoints are public. They need the storefront key and no customer token.

## Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/shop/currencies` | GET | List every store currency |
| `/api/shop/currencies/{id}` | GET | Get one currency by its numeric id |

## Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | integer | 1 | Page number (1-based) |
| `per_page` | integer | 10 | Items per page. Capped at 50. |

Pagination headers (`X-Total-Count`, `X-Page`, `X-Per-Page`, `X-Total-Pages`) are returned on the list — see [Pagination](/api/pagination).

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Accept` | No | `application/json` |
| `X-Channel` | No | The channel to read from |
| `X-Locale` | No | The locale for localized text |

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Currency id |
| `code` | string | ISO 4217 currency code, such as `USD` |
| `name` | string | The currency's name |
| `symbol` | string | The currency symbol, such as `$` |
| `decimal` | integer | Number of decimal places a price uses |
| `groupSeparator` | string | The thousands separator |
| `decimalSeparator` | string | The decimal separator |

The list answers a JSON array. The single read answers one object.

## Use Cases

- **Currency switcher** — list the currencies and offer them. Send the chosen `code` in `X-Currency` on later requests to get prices in that currency.
- **Price formatting** — format an amount with `symbol`, `decimal`, `groupSeparator` and `decimalSeparator`, or use the `formatted*` fields the other endpoints return.

## Related Resources

- [GraphQL: List Currencies](/api/graphql-api/shop/queries/get-currencies) — the same data over GraphQL
- [List Channels and Get One by ID](/api/rest-api/shop/channels/get-channels) — the channels a currency belongs to
- [Get the Public Store Settings of the Current Channel](/api/rest-api/shop/store-config/)
