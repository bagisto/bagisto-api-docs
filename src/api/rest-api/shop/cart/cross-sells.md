---
outline: false
examples:
  - id: cart-cross-sells
    title: List Cross-Sell Products for the Current Cart
    description: Read the cross-sell products configured for the items in the cart the bearer token identifies. The answer is a bare JSON array of product summaries.
    request: |
      curl -X GET "http://localhost/api/shop/cart/cross-sells" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer 62f2b3f5-a455-4c78-93ba-eabca63d32ec"
    response: |
      HTTP/1.1 200 OK

      [
        {
          "id": 229,
          "sku": "ACME-SOCKS-001",
          "name": "Acme Cotton Socks",
          "price": 12.5,
          "formattedPrice": "$12.50",
          "baseImageUrl": "https://api-demo.bagisto.com/storage/product/229/XaW3Oqh8DEq6qm4JwNJ7x9EnhjW9CllTuiJthBpX.webp"
        },
        {
          "id": 232,
          "sku": "ACME-LACES-001",
          "name": "Acme Spare Laces",
          "price": 4,
          "formattedPrice": "$4.00",
          "baseImageUrl": "https://api-demo.bagisto.com/storage/product/232/2HCv4W2RyB7zFHKanwiZiv1WpMO0sP96oklzJ3RK.webp"
        }
      ]
    commonErrors:
      - error: 401 Unauthorized
        cause: No bearer token was sent, so there is no cart to recommend against — or the `X-STOREFRONT-KEY` header is missing
        solution: Send the storefront key and the cart token from Create Cart, or the signed-in customer's access token.
      - error: 403 Forbidden
        cause: invalid_key — the storefront key is invalid or inactive
        solution: Send a valid X-STOREFRONT-KEY for this channel.
      - error: 401 Unauthorized
        cause: The bearer cart token is invalid — it resolves to no cart
        solution: Create a cart with POST /api/shop/cart and use the cartToken it returns.

  - id: cart-cross-sells-empty
    title: Read the Cross-Sells of an Empty Cart
    description: An empty cart has no items to recommend against, so the call answers with an empty array rather than an error.
    request: |
      curl -X GET "http://localhost/api/shop/cart/cross-sells" \
        -H "Accept: application/json" \
        -H "X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
        -H "Authorization: Bearer 62f2b3f5-a455-4c78-93ba-eabca63d32ec"
    response: |
      HTTP/1.1 200 OK

      []

---

# List Cross-Sell Products for the Current Cart

Returns the cross-sell products configured for the items in the cart the bearer token identifies. Cross-sells are the "goes well with this" products an admin links to a product in the catalog, and this is the call that fills the recommendation strip under a cart page.

The cart is identified by the token in the `Authorization` header, as everywhere else in the Cart area, so the call takes no path parameter and no request body.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/shop/cart/cross-sells` | GET |

## Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | integer | No | The collection page number. Declared on the operation, default `1`. |
| `per_page` | integer | No | Items per page. Declared on the operation, default `10`, maximum `50`. |

Both are declared by the generated specification, but the REST answer does not honour them: the provider builds the whole list and returns it as a plain array, and applies the page arguments only on the GraphQL side of the same operation. Treat the response as a complete list, and cap it in the client if a card strip needs fewer rows.

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `Accept` | Yes | `application/json` |
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `Authorization` | Yes | `Bearer <cartToken>` for a guest, or the customer's Bearer token when signed in |
| `X-Locale` | No | Locale code. Changes the language the product `name` comes back in. |
| `X-Channel` | No | Channel code. Defaults to the current channel. |
| `X-Currency` | No | Currency code. Changes `formattedPrice`. |

## Response Fields

`200 OK`, with a bare JSON array of product summaries — no wrapper object and no pagination envelope. An empty cart, or a cart whose products have no cross-sells, answers `200` with `[]`.

| Field | Type | Description |
|-------|------|-------------|
| `id` | integer | Numeric product id of the recommended product. Pass it to [Get Product](/api/rest-api/shop/products/get-product) for the full detail. |
| `sku` | string | Product SKU. |
| `name` | string | Product name in the active locale. |
| `price` | number | Raw product price. |
| `formattedPrice` | string | The same price, formatted in the active currency. |
| `baseImageUrl` | string | URL of the product's base image. |

Every field is nullable in the schema. The card is a **summary**, not a product document: there is no stock figure, no option set and no description here, so read `id` and fetch the rest when a card needs more than a name, a price and an image.

## How the List is Built

Three rules decide what comes back.

1. **The source is the cart, not the catalog.** The provider takes the `product_id` of every line in the cart and collects the cross-sell relations of those products — the same relations an admin sets per product under the Links section. Nothing is recommended for an empty cart, which is why it answers `[]`.
2. **Products already in the cart are excluded.** The collected ids have the cart's own product ids subtracted and are then de-duplicated, so a cross-sell that two lines share appears once and a cross-sell the shopper has already added does not appear at all.
3. **The length is a store setting.** The list is capped by *Configure → Catalog → Products → Cart view page configuration → Allowed number of Cross-Sell Products*. Bagisto ships no default for this setting; while it is unset no cap is applied and every eligible cross-sell comes back, so set it if the strip must stay short.

Ordering is the database's own — no sort is applied — so do not rely on the position of a card.

## Error Responses

The operation declares these statuses:

| Status | Meaning |
|--------|---------|
| `401` | A bearer cart token is required, or the storefront key header is missing (`missing_key`). |
| `403` | The storefront key is invalid or inactive (`invalid_key`), or the bearer may not act on this cart. |
| `401` | The bearer cart token is invalid. |

A missing bearer token is reported as a problem document:

```json
{
  "type": "/errors/401",
  "title": "Unauthorized",
  "status": 401,
  "detail": "Authentication token is required"
}
```

There is no "no recommendations" error. An empty array is the normal answer for a cart with nothing to recommend, so branch on the array's length rather than on a status code.

## Related Resources

- [Get the Cart](/api/rest-api/shop/cart/get-cart) — the cart these recommendations are built from
- [Add a Product to the Cart](/api/rest-api/shop/cart/add-to-cart) — add a recommended product by its `id`
- [Get Product](/api/rest-api/shop/products/get-product) — full detail for a recommended product
- [List Cross-Sell Products for the Current Cart (GraphQL)](/api/graphql-api/shop/queries/get-cart-cross-sells) — the same operation as a cursor connection
- [Cart Workflow](/api/workflows/shop/cart) — where the cross-sell call fits in a cart page
