---
outline: false
apiType: graphql
examples:
  - id: get-default-channel
    title: Get the Default Channel
    description: The store's default channel with its code, theme and maintenance state. The locales, currencies and inventory sources are returned whole, with no sub-selection.
    query: |
      query defaultChannel {
        defaultChannel {
          _id
          code
          hostname
          name
          timezone
          theme
          isMaintenanceOn
          maintenanceModeText
          baseCurrencyId
          defaultLocaleId
          rootCategoryId
          logoUrl
          faviconUrl
          locales
          currencies
          inventorySources
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "defaultChannel": {
            "_id": 1,
            "code": "default",
            "hostname": "http://localhost",
            "name": "Default",
            "timezone": null,
            "theme": "default",
            "isMaintenanceOn": false,
            "maintenanceModeText": null,
            "baseCurrencyId": 1,
            "defaultLocaleId": 1,
            "rootCategoryId": 1,
            "logoUrl": null,
            "faviconUrl": null,
            "locales": [{ "id": 1, "code": "en", "name": "English" }],
            "currencies": [{ "id": 1, "code": "USD", "name": "US Dollar", "symbol": "$" }],
            "inventorySources": [{ "id": 1, "code": "default", "name": "Default" }]
          }
        }
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: missing_key - the X-STOREFRONT-KEY header was not sent
        solution: Send the channel's storefront key on every shop request.
---

# Get the Default Channel

Returns the store's default channel together with its locales, currencies, inventory sources and root category. It takes no arguments.

A client calls it at start-up to learn which locale and currency to default to, and which theme and maintenance state the store is in.

## Operation

| Operation | Type | Arguments |
|-----------|------|-----------|
| `defaultChannel` | Query | none |

It returns **one channel object**, not a connection. Earlier releases answered a list holding the channel.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | Resource identifier |
| `_id` | `Int!` | Numeric channel id |
| `code` | `String` | The channel code, the value `X-Channel` accepts |
| `name` | `String` | The channel's name |
| `description` | `String` | The channel's description |
| `hostname` | `String` | The channel's hostname |
| `timezone` | `String` | The channel's timezone |
| `theme` | `String` | The storefront theme code |
| `isMaintenanceOn` | `Boolean` | `true` when the channel is in maintenance mode |
| `maintenanceModeText` | `String` | The message to show during maintenance |
| `baseCurrencyId` | `Int` | The id of the base currency |
| `defaultLocaleId` | `Int` | The id of the default locale |
| `rootCategoryId` | `Int` | The id of the root category |
| `logoUrl` / `faviconUrl` | `String` | The channel's logo and favicon URLs |
| `locales` | `Iterable` | The channel's locales, returned whole |
| `currencies` | `Iterable` | The channel's currencies, returned whole |
| `inventorySources` | `Iterable` | The channel's inventory sources, returned whole |
| `translations` | `Iterable` | The channel's translations, returned whole |
| `createdAt` / `updatedAt` | `String` | Timestamps |

`locales`, `currencies`, `inventorySources` and `translations` are plain JSON values: select them by name and do not give them a sub-selection.

## Related Resources

- [Get Channels](/api/graphql-api/shop/queries/get-channels)
- [Get a Channel by ID](/api/graphql-api/shop/queries/get-channel)
- [Get the Public Store Settings of the Current Channel](/api/graphql-api/shop/store-config/)
