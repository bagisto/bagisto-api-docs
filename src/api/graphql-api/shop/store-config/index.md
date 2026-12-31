---
outline: false
apiType: graphql
examples:
  - id: store-config
    title: Get the Public Store Settings of the Current Channel
    description: Every non-secret setting of the current channel in one query. All 105 fields are selectable, and a setting that is not configured comes back as null, 0 or an empty list.
    query: |
      query storeConfig {
        storeConfig {
          id
          channel
          locale
          guestCheckoutEnabled
          cartCrossSellEnabled
          estimateShippingEnabled
          reorderEnabled
          minimumOrderEnabled
          minimumOrderAmount
          minimumOrderIncludesDiscount
          minimumOrderIncludesTax
          minimumOrderMessage
          customerReviewEnabled
          guestReviewEnabled
          reviewerNameCensored
          reviewSummary
          compareEnabled
          wishlistEnabled
          buyNowEnabled
          buyNowButtonEnabled
          imageSearchEnabled
          socialShareEnabled
          socialShareProviders
          socialShareMessage
          cartSummary
          cartPageEnabled
          miniCartEnabled
          miniCartOfferInfo
          relatedProductsLimit
          upSellProductsLimit
          crossSellProductsLimit
          orderNumberPrefix
          orderNumberLength
          orderNumberSuffix
          loginRedirectTo
          headerOfferTitle
          headerOfferLinkTitle
          headerOfferLink
          productsPerPage
          listingMode
          defaultSortBy
          emailVerificationRequired
          newsletterEnabled
          socialLoginProviders
          captchaEnabled
          taxCartDisplayPrices
          taxCartDisplaySubtotal
          taxCartDisplayShipping
          taxCartShowBreakdown
          taxOrderDisplayPrices
          taxOrderDisplaySubtotal
          taxOrderDisplayShipping
          gdprEnabled
          euWithdrawalEnabled
          adminReorderEnabled
          backordersEnabled
          orderNumberGenerator
          orderMaxRetryAttempts
          searchMinQueryLength
          searchMaxQueryLength
          categoryView
          breadcrumbsEnabled
          footerCopyright
          weightUnit
          customCss
          customJavascript
          speculationRules
          sitemapEnabled
          contactName
          contactEmail
          richSnippets
          aiImageSearchEnabled
          aiReviewTranslationEnabled
          aiCheckoutMessageEnabled
          captchaSiteKey
          signupNewsletterEnabled
          addressCountryRequired
          addressStateRequired
          addressPostcodeRequired
          addressStreetLines
          addressAllowedCountries
          taxCalculationBasedOn
          taxProductPrices
          taxShippingPrices
          taxShippingCategoryId
          taxProductCategoryId
          taxApplyOn
          taxDefaultCountry
          taxDefaultState
          taxDefaultPostcode
          storeInformation
          gdprAgreementEnabled
          gdprAgreementLabel
          gdprAgreementContent
          cookieConsentEnabled
          cookieConsentPosition
          cookieConsentDescription
          cookieConsentStaticBlockIdentifier
          cookieConsentCategories
          returnWindowDays
          returnPolicy
          returnAllowedFileTypes
          returnAllowedProductTypes
          returnAfterCancelledAllowed
          returnAfterDeclinedAllowed
        }
      }
    variables: |
      {}
    response: |
      {
        "data": {
          "storeConfig": {
            "id": "default",
            "channel": "default",
            "locale": "en",
            "guestCheckoutEnabled": true,
            "cartCrossSellEnabled": true,
            "estimateShippingEnabled": true,
            "reorderEnabled": true,
            "minimumOrderEnabled": true,
            "minimumOrderAmount": 25,
            "minimumOrderIncludesDiscount": false,
            "minimumOrderIncludesTax": false,
            "minimumOrderMessage": "The minimum order amount is 25.",
            "customerReviewEnabled": true,
            "guestReviewEnabled": false,
            "reviewerNameCensored": true,
            "reviewSummary": "review_counts",
            "compareEnabled": true,
            "wishlistEnabled": true,
            "buyNowEnabled": true,
            "buyNowButtonEnabled": true,
            "imageSearchEnabled": true,
            "socialShareEnabled": false,
            "socialShareProviders": [],
            "socialShareMessage": null,
            "cartSummary": "display_number_of_items_in_cart",
            "cartPageEnabled": true,
            "miniCartEnabled": true,
            "miniCartOfferInfo": null,
            "relatedProductsLimit": 4,
            "upSellProductsLimit": 4,
            "crossSellProductsLimit": 4,
            "orderNumberPrefix": null,
            "orderNumberLength": null,
            "orderNumberSuffix": null,
            "loginRedirectTo": "home",
            "headerOfferTitle": null,
            "headerOfferLinkTitle": null,
            "headerOfferLink": null,
            "productsPerPage": 12,
            "listingMode": "grid",
            "defaultSortBy": "name-desc",
            "emailVerificationRequired": false,
            "newsletterEnabled": true,
            "socialLoginProviders": [
              "google",
              "facebook"
            ],
            "captchaEnabled": false,
            "taxCartDisplayPrices": "excluding_tax",
            "taxCartDisplaySubtotal": "excluding_tax",
            "taxCartDisplayShipping": "excluding_tax",
            "taxCartShowBreakdown": false,
            "taxOrderDisplayPrices": "excluding_tax",
            "taxOrderDisplaySubtotal": "excluding_tax",
            "taxOrderDisplayShipping": "excluding_tax",
            "gdprEnabled": false,
            "euWithdrawalEnabled": false,
            "adminReorderEnabled": true,
            "backordersEnabled": false,
            "orderNumberGenerator": null,
            "orderMaxRetryAttempts": 3,
            "searchMinQueryLength": 0,
            "searchMaxQueryLength": 1000,
            "categoryView": "default",
            "breadcrumbsEnabled": true,
            "footerCopyright": "© 2026 Store. All rights reserved.",
            "weightUnit": "kgs",
            "customCss": null,
            "customJavascript": null,
            "speculationRules": null,
            "sitemapEnabled": true,
            "contactName": "Store",
            "contactEmail": "store@example.com",
            "richSnippets": {
              "products": {
                "enabled": false,
                "showSku": false,
                "showWeight": false,
                "showCategories": false,
                "showImages": false,
                "showReviews": false,
                "showRatings": false,
                "showOffers": false
              },
              "categories": {
                "enabled": false,
                "showSearchInputField": false
              }
            },
            "aiImageSearchEnabled": false,
            "aiReviewTranslationEnabled": false,
            "aiCheckoutMessageEnabled": false,
            "captchaSiteKey": null,
            "signupNewsletterEnabled": true,
            "addressCountryRequired": true,
            "addressStateRequired": true,
            "addressPostcodeRequired": true,
            "addressStreetLines": 1,
            "addressAllowedCountries": [],
            "taxCalculationBasedOn": "shipping_address",
            "taxProductPrices": "excluding_tax",
            "taxShippingPrices": "excluding_tax",
            "taxShippingCategoryId": null,
            "taxProductCategoryId": null,
            "taxApplyOn": "after_discount",
            "taxDefaultCountry": null,
            "taxDefaultState": null,
            "taxDefaultPostcode": null,
            "storeInformation": {
              "storeName": "Store",
              "address": null,
              "city": null,
              "state": null,
              "country": null,
              "zipcode": null,
              "vatNumber": null,
              "contact": null,
              "bankDetails": null
            },
            "gdprAgreementEnabled": false,
            "gdprAgreementLabel": null,
            "gdprAgreementContent": null,
            "cookieConsentEnabled": false,
            "cookieConsentPosition": "bottom-left",
            "cookieConsentDescription": null,
            "cookieConsentStaticBlockIdentifier": null,
            "cookieConsentCategories": {
              "strictly_necessary": null,
              "basic_interaction": null,
              "experience_enhancement": null,
              "measurements": null,
              "targeting_advertising": null
            },
            "returnWindowDays": 14,
            "returnPolicy": null,
            "returnAllowedFileTypes": [
              "image/jpeg",
              "image/png",
              "image/webp"
            ],
            "returnAllowedProductTypes": [
              "simple"
            ],
            "returnAfterCancelledAllowed": false,
            "returnAfterDeclinedAllowed": false
          }
        }
      }
    commonErrors:
      - error: 401 Unauthorized
        cause: missing_key - the X-STOREFRONT-KEY header was not sent
        solution: Send the channel's storefront key on every shop request.
      - error: 403 Forbidden
        cause: invalid_key - the storefront key is invalid or inactive, or not allowed from this IP address
        solution: Send a valid key for this channel and check the key's IP allow list.
---

# Get the Public Store Settings of the Current Channel

One query that returns every non-secret storefront setting of the current channel: what the catalog looks like, what the cart and checkout allow, which account rules apply, how prices display, and which optional features are switched on. Nothing here is customer-scoped, so it needs the storefront key only.

A headless storefront reads this **before it renders anything**. The answer decides whether a guest can check out, whether a wishlist or compare button exists at all, how many products a listing page asks for, whether prices are shown with tax, and which social login buttons to draw. Without it a client has to hardcode the store's configuration, which then drifts from the admin panel.

The REST equivalent is [`GET /api/shop/store-config`](/api/rest-api/shop/store-config/). Both return the same settings.

## Operation

| Operation | Type | Arguments |
|-----------|------|-----------|
| `storeConfig` | Query | none |

```
POST /api/graphql
X-STOREFRONT-KEY: pk_storefront_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
Content-Type: application/json
```

## Request Headers

| Header | Required | Description |
|--------|----------|-------------|
| `X-STOREFRONT-KEY` | Yes | Your storefront API key |
| `X-Channel` | No | Read another channel's settings. Defaults to the current channel. An unknown code is rejected with `400` and `error: invalid_channel`. |
| `X-Locale` | No | Read the locale-dependent text in another locale. Must be a locale the channel carries, otherwise the channel's default locale is used without an error. |

No `Authorization` header: the response is the same for a guest and for a signed-in customer.

## Response Fields

`storeConfig` returns **one object**, not a connection or a list. Select only the fields you need. A field you select that is not configured comes back as `null`, `0` or an empty list, so test values and not whether the key is present. The field set is the same for every channel and locale; only the values differ.

Fields that hold a list or an object (`socialLoginProviders`, `richSnippets`, `storeInformation`, `cookieConsentCategories` and similar) are returned as a whole value, so they take no sub-selection.

### Channel and Locale

What the rest of the answer was read for. Cache the response under this pair.

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | The channel code, which is this resource's identifier. |
| `channel` | string | The channel the settings were read for — the current channel, or the one named in `X-Channel`. |
| `locale` | string | The locale the localized text was read in — the one named in `X-Locale`, or the channel's default locale. |

### Catalog Listing and Search

What a listing page asks the catalog for, and the limits a search box has to respect.

| Field | Type | Description |
|-------|------|-------------|
| `productsPerPage` | integer | The default page size — the first entry of the admin's comma-separated page-size list, or `12` when the list is empty or invalid. Send it as `first` on [List Products with Search, Filters, Sorting and Pagination](/api/graphql-api/shop/queries/get-products). |
| `listingMode` | string | The default listing layout, `grid` or `list`. Falls back to `grid`. |
| `defaultSortBy` | string | The default sort key: `name-asc`, `name-desc`, `created_at-desc`, `created_at-asc`, `price-asc` or `price-desc`. Falls back to `price-desc` when the admin has not set one. |
| `categoryView` | string | The category page layout, `default` or `sidebar`. |
| `breadcrumbsEnabled` | boolean | `true` when the storefront draws breadcrumbs. |
| `searchMinQueryLength` | integer | Shortest search term the search engine accepts. `0` when unset — validate client-side before calling the search endpoint. |
| `searchMaxQueryLength` | integer | Longest search term accepted, `1000` when unset. |
| `imageSearchEnabled` | boolean | `true` when search by uploaded image is switched on. |

### Product Page Features

Which buttons and blocks a product page carries, and how many companion products to draw.

| Field | Type | Description |
|-------|------|-------------|
| `compareEnabled` | boolean | `true` when products can be added to the compare list. |
| `wishlistEnabled` | boolean | `true` when products can be added to a wishlist. |
| `buyNowEnabled` | boolean | `true` when the product page carries a buy-now button that skips the cart. |
| `buyNowButtonEnabled` | boolean | The same value as `buyNowEnabled`, kept for clients that read the older name. |
| `relatedProductsLimit` | integer | How many related products to show on a product page. `null` when unset. |
| `upSellProductsLimit` | integer | How many up-sell products to show on a product page. `null` when unset. |
| `crossSellProductsLimit` | integer | How many cross-sell products to show on the cart page. `null` when unset. |
| `socialShareEnabled` | boolean | `true` when a product can be shared to a social network. |
| `socialShareProviders` | array | The networks to draw, in the order the storefront lists them: `facebook`, `twitter`, `pinterest`, `whatsapp`, `linkedin`, `email`. Only the ones switched on appear, and the array is **empty when `socialShareEnabled` is false**. |
| `socialShareMessage` | string | The message prefilled when a product is shared. `null` when unset. |

### Reviews

Whether the review form is shown at all, who may use it, and how a rating is summarised.

| Field | Type | Description |
|-------|------|-------------|
| `customerReviewEnabled` | boolean | `true` when a signed-in customer may review a product. |
| `guestReviewEnabled` | boolean | `true` when a review may be left without an account. |
| `reviewerNameCensored` | boolean | `true` when the reviewer's name is to be printed abbreviated rather than in full. |
| `reviewSummary` | string | How a product's rating is summarised: `star_counts` (the star breakdown) or `review_counts` (the number of reviews). Defaults to `review_counts`. |

### Cart and Mini Cart

Whether a cart page and a mini cart exist, and what the mini cart counts.

| Field | Type | Description |
|-------|------|-------------|
| `cartPageEnabled` | boolean | `true` when the store has a cart page. When `false`, the storefront sends a shopper straight to checkout. |
| `miniCartEnabled` | boolean | `true` when the header carries a mini cart. |
| `cartSummary` | string | What the mini cart counts: `display_number_of_items_in_cart` (distinct items) or `display_item_quantity` (total quantity). Defaults to `display_number_of_items_in_cart`. |
| `miniCartOfferInfo` | string | The offer text printed on the mini cart. `null` when unset. |
| `cartCrossSellEnabled` | boolean | `true` when the cart shows cross-sell products, which are read with the [`cartCrossSells`](/api/graphql-api/shop/queries/get-cart-cross-sells) query. |
| `estimateShippingEnabled` | boolean | `true` when the cart offers a shipping estimate before checkout. |
| `backordersEnabled` | boolean | `true` when an out-of-stock product can still be added to the cart. |

### Checkout and Order Rules

The rules the checkout has to enforce client-side before it posts anything.

| Field | Type | Description |
|-------|------|-------------|
| `guestCheckoutEnabled` | boolean | `true` when an order can be placed without an account. When `false`, send the shopper to login or registration before checkout. |
| `minimumOrderEnabled` | boolean | `true` when the store enforces a minimum order amount. |
| `minimumOrderAmount` | number | The minimum, as configured in the admin panel. It is **not converted** to the requested currency — compare it against the cart's base totals. `null` when not numeric. |
| `minimumOrderIncludesDiscount` | boolean | `true` when the discount counts towards the minimum. |
| `minimumOrderIncludesTax` | boolean | `true` when tax counts towards the minimum. |
| `minimumOrderMessage` | string | The message to show when the cart is below the minimum. `null` when unset. |
| `reorderEnabled` | boolean | `true` when a customer may reorder a past order from the storefront. |
| `adminReorderEnabled` | boolean | `true` when an administrator may reorder on a customer's behalf. Informational for a storefront. |
| `orderNumberPrefix` | string | The prefix the store puts in front of an order number. `null` when unset. |
| `orderNumberLength` | integer | The configured order-number length. `null` when unset. |
| `orderNumberSuffix` | string | The suffix appended to an order number. `null` when unset. |
| `orderNumberGenerator` | string | The class the store generates order numbers with. `null` for the default generator. |
| `orderMaxRetryAttempts` | integer | How many times the server retries placing an order before failing. `3` when unset. |

### Tax Display and Calculation

How to print a price, and what the server will do when it recalculates. The display fields govern the storefront's own formatting; the calculation fields explain the totals the cart returns.

| Field | Type | Description |
|-------|------|-------------|
| `taxCartDisplayPrices` | string | How item prices are shown in the cart: `excluding_tax`, `including_tax` or `both`. |
| `taxCartDisplaySubtotal` | string | How the cart subtotal is shown: `excluding_tax`, `including_tax` or `both`. |
| `taxCartDisplayShipping` | string | How the cart's shipping amount is shown: `excluding_tax`, `including_tax` or `both`. |
| `taxCartShowBreakdown` | boolean | `true` when the cart lists tax per rate rather than as one line. |
| `taxOrderDisplayPrices` | string | The same choice for an order, invoice or credit memo. |
| `taxOrderDisplaySubtotal` | string | The subtotal display for an order, invoice or credit memo. |
| `taxOrderDisplayShipping` | string | The shipping display for an order, invoice or credit memo. |
| `taxCalculationBasedOn` | string | The address tax is calculated for: `shipping_address`, `billing_address` or `shipping_origin`. Defaults to `shipping_address`. |
| `taxProductPrices` | string | Whether catalog prices already include tax: `excluding_tax` or `including_tax`. Defaults to `excluding_tax`. |
| `taxShippingPrices` | string | Whether shipping rates already include tax: `excluding_tax` or `including_tax`. Defaults to `excluding_tax`. |
| `taxApplyOn` | string | Whether tax is applied `before_discount` or `after_discount`. Defaults to `after_discount`. |
| `taxShippingCategoryId` | integer | The tax category applied to shipping, `null` when none is configured. |
| `taxProductCategoryId` | integer | The default tax category for products, `null` when none is configured. |
| `taxDefaultCountry` | string | The country tax is calculated for until the shopper gives an address. `null` when unset. |
| `taxDefaultState` | string | The matching default state. `null` when unset. |
| `taxDefaultPostcode` | string | The matching default postcode. `null` when unset. |

### Customer Accounts and Addresses

What the registration, login and address forms must ask for.

| Field | Type | Description |
|-------|------|-------------|
| `emailVerificationRequired` | boolean | `true` when a new account must confirm its email address before it can sign in. |
| `newsletterEnabled` | boolean | `true` when the store accepts newsletter subscriptions at all. |
| `signupNewsletterEnabled` | boolean | `true` when the registration form carries a newsletter opt-in. |
| `loginRedirectTo` | string | Where to send a customer after login: `home` or `account`. Defaults to `home`. |
| `captchaEnabled` | boolean | `true` when the store's forms are protected by a captcha. |
| `captchaSiteKey` | string | The public site key to initialise the captcha widget with. `null` when unset. The secret key is never returned. |
| `socialLoginProviders` | array | The providers [Log In with a Social Account](/api/graphql-api/shop/mutations/social-login) can sign a customer in with, out of `google`, `facebook` and `linkedin`. A provider is listed only when it is switched on **and** its client id is saved; the client id itself is never returned. |
| `addressCountryRequired` | boolean | `true` when an address must carry a country. |
| `addressStateRequired` | boolean | `true` when an address must carry a state. |
| `addressPostcodeRequired` | boolean | `true` when an address must carry a postcode. |
| `addressStreetLines` | integer | How many street lines the address form shows. At least `1`. |
| `addressAllowedCountries` | array | The country codes the channel allows in an address, for example `["US", "IN"]`. It is the channel's list on Bagisto v2.5.2 and v2.5.3 and an empty list on v2.5.0 and v2.5.1, where the API cannot read one. An empty list means no restriction is reported. |

### Returns

Whether to offer a return at all, and what the return form may accept.

| Field | Type | Description |
|-------|------|-------------|
| `returnWindowDays` | integer | Days after delivery within which a return can be requested; `7` in a stock installation, `0` when the setting is cleared. |
| `returnPolicy` | string | The return policy text, in the request locale. `null` when unset. |
| `returnAllowedFileTypes` | array | The file types a return request may attach. The admin setting is a multiselect of **MIME types** — `image/jpeg`, `image/png`, `image/webp` — so these are MIME types, not extensions. Empty when the setting is cleared. |
| `returnAllowedProductTypes` | array | The product types a return may be raised for, out of `simple`, `configurable`, `bundle` and `grouped`. |
| `returnAfterCancelledAllowed` | boolean | `true` when a new return may follow a cancelled one. |
| `returnAfterDeclinedAllowed` | boolean | `true` when a new return may follow a declined one. |

The OpenAPI document's example shows `returnAllowedFileTypes` as `["png", "jpg"]`. The admin setting it is read from offers MIME types only, so a real store returns values like `image/jpeg`; the example on this page follows the code.

### GDPR, Cookie Consent and EU Withdrawal

The consent surfaces a storefront in the EU has to draw, and whether the two compliance features accept requests.

| Field | Type | Description |
|-------|------|-------------|
| `gdprEnabled` | boolean | `true` when customers can raise GDPR data requests. The same value [Check Whether GDPR Requests Are Enabled](/api/graphql-api/shop/gdpr-requests/queries/gdpr-status) returns. |
| `gdprAgreementEnabled` | boolean | `true` when the registration form must carry a GDPR agreement checkbox. |
| `gdprAgreementLabel` | string | The checkbox label, in the request locale. `null` when unset. |
| `gdprAgreementContent` | string | The agreement body, in the request locale. `null` when unset. |
| `cookieConsentEnabled` | boolean | `true` when the cookie consent notice is to be shown. |
| `cookieConsentPosition` | string | Where the notice sits: `bottom-left`, `bottom-right`, `top-left`, `top-right` or `center`. Defaults to `bottom-left`. |
| `cookieConsentDescription` | string | The notice text, in the request locale. `null` when unset. |
| `cookieConsentStaticBlockIdentifier` | string | The identifier of the CMS block to show inside the notice. `null` when unset. |
| `cookieConsentCategories` | object | The text of each category a shopper can accept or refuse, keyed `strictly_necessary`, `basic_interaction`, `experience_enhancement`, `measurements` and `targeting_advertising`. A category with no text is `null`. **These five keys are snake_case**, unlike every other key in the response. |
| `euWithdrawalEnabled` | boolean | `true` when customers can exercise the EU right of withdrawal. The same value [Check Whether EU Withdrawal Is Enabled](/api/graphql-api/shop/eu-withdrawal/queries/eu-withdrawal-status) returns. |

### SEO and Page Hints

What the storefront is expected to put in the document head.

| Field | Type | Description |
|-------|------|-------------|
| `richSnippets` | object | Which structured-data blocks to print. `products` carries `enabled`, `showSku`, `showWeight`, `showCategories`, `showImages`, `showReviews`, `showRatings` and `showOffers`; `categories` carries `enabled` and `showSearchInputField`. Every value is a boolean. |
| `sitemapEnabled` | boolean | `true` when the store publishes an XML sitemap. |
| `speculationRules` | object | The speculation-rules document the storefront is to print, with a `prerender` and/or `prefetch` entry built from the admin's eagerness and ignore lists. **`null` when speculation rules are switched off**, and empty when they are on but neither prerender nor prefetch is enabled. |

### Branding, Content and Store Information

The copy and the store identity a storefront prints around the catalog.

| Field | Type | Description |
|-------|------|-------------|
| `headerOfferTitle` | string | The promotional line in the header. `null` when unset. |
| `headerOfferLinkTitle` | string | The link text beside it. `null` when unset. |
| `headerOfferLink` | string | Where that link points. `null` when unset. |
| `footerCopyright` | string | The footer copyright line, in the request locale. `null` when unset. |
| `weightUnit` | string | The unit product weights are quoted in, `kgs` or `lbs`. Defaults to `kgs`. |
| `customCss` | string | Store-wide custom CSS the storefront is expected to inject. `null` when unset. |
| `customJavascript` | string | Store-wide custom JavaScript the storefront is expected to inject. `null` when unset. Treat it as store-authored code and inject it only if your client is prepared to run it. |
| `contactName` | string | The store contact name used on outgoing email. `null` when unset. |
| `contactEmail` | string | The store contact email address. `null` when unset. |
| `storeInformation` | object | The store address and contact details printed on customer documents, keyed `storeName`, `address`, `city`, `state`, `country`, `zipcode`, `vatNumber`, `contact` and `bankDetails`. Each value is a string or `null`. |

### Magic AI Storefront Features

Three optional AI features. Each is `true` only when Magic AI itself is enabled **and** that feature is enabled, so a client needs to read one field, not two.

| Field | Type | Description |
|-------|------|-------------|
| `aiImageSearchEnabled` | boolean | `true` when AI image search is available. Distinct from `imageSearchEnabled`, which is the catalog's own image search. |
| `aiReviewTranslationEnabled` | boolean | `true` when a review can be translated on demand. |
| `aiCheckoutMessageEnabled` | boolean | `true` when checkout shows an AI-written message. |

## Where the Values Come From

Every field is read from the admin panel's system configuration at request time — the same rows the **Configure** screens write.

- **Channel scoping.** Most of these settings are channel-based, so `X-Channel` genuinely changes the answer. A multi-store client must read the configuration per channel, not once per application.
- **Locale scoping.** The settings stored per locale are the prose ones: `returnPolicy`, `footerCopyright`, `gdprAgreementLabel`, `gdprAgreementContent`, `cookieConsentDescription` and the five `cookieConsentCategories` texts. The rest are the same text in every locale.
- **No currency conversion.** Nothing here reads the active currency. `minimumOrderAmount` is the number the administrator typed, in the channel's own terms.

Only non-secret values are exposed. The captcha secret, the social login client ids and secrets, and the search engine credentials are deliberately left out.

## Caching

This query is not HTTP-cached and the provider rebuilds it on every request. The configuration behind it changes only when somebody saves an admin screen, which makes it one of the few storefront responses worth caching hard in the client.

- Read it once at boot and keep it for the life of the session.
- **Key the cache by channel and locale**, not by URL — the same request answers differently per `X-Channel` and `X-Locale`.
- Invalidate it on deploy, or on a timer measured in hours. There is no cache header or version field to compare against.

## Error Responses

| Status | `error` | Meaning |
|--------|---------|---------|
| `401` | `missing_key` | The `X-STOREFRONT-KEY` header is missing. |
| `403` | `invalid_key` | The storefront key is invalid or inactive, or not allowed from this IP address. |
| `400` | `invalid_channel` | The `X-Channel` code is not one the store has. |

An `X-Locale` the channel does not carry is **not** an error: the channel's default locale is used, and `locale` in the response tells you which one you got.

## Related Resources

- [Get the Active Theme of the Current Channel](/api/graphql-api/shop/theme/) — the theme the same channel is drawn with
- [Get Channels](/api/graphql-api/shop/queries/get-channels) — the channel codes `X-Channel` accepts
- [List Store Locales](/api/graphql-api/shop/locales/queries/locales) — the locale codes `X-Locale` accepts
- [Check Whether GDPR Requests Are Enabled](/api/graphql-api/shop/gdpr-requests/queries/gdpr-status) — the same flag on its own
- [Check Whether EU Withdrawal Is Enabled](/api/graphql-api/shop/eu-withdrawal/queries/eu-withdrawal-status) — the same flag on its own
- [Authentication](/api/graphql-api/authentication) — the storefront key model
