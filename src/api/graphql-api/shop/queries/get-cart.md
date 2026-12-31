---
outline: false
examples:
  - id: get-cart-details
    title: Get Cart Details
    description: Retrieve the current shopping cart with all items.
    query: |
      query cart {
        cart {
          id
          _id
          grandTotal
          discountAmount
          cartToken
          customerId
          channelId
          subtotal
          baseSubtotal
          discountAmount
          baseDiscountAmount
          taxAmount
          baseTaxAmount
          shippingAmount
          baseShippingAmount
          grandTotal
          baseGrandTotal
          formattedSubtotal
          formattedDiscountAmount
          formattedTaxAmount
          formattedShippingAmount
          formattedGrandTotal
          couponCode
          items {
            totalCount
            pageInfo {
              startCursor
              endCursor
              hasNextPage
              hasPreviousPage
            }
            edges {
              cursor
              node {
                id
                cartId
                productId
                name
                sku
                quantity
                price
                basePrice
                total
                baseImage
                baseTotal
                discountAmount
                baseDiscountAmount
                taxAmount
                baseTaxAmount
                type
                formattedPrice
                formattedTotal
                priceInclTax
                basePriceInclTax
                formattedPriceInclTax
                totalInclTax
                baseTotalInclTax
                formattedTotalInclTax
                productUrlKey
                canChangeQty
                options
              }
            }
          }
          success
          message
          sessionToken
          isGuest
          itemsQty
          itemsCount
          haveStockableItems
          paymentMethod
          paymentMethodTitle
          subTotalInclTax
          baseSubTotalInclTax
          formattedSubTotalInclTax
          taxTotal
          formattedTaxTotal
          shippingAmountInclTax
          baseShippingAmountInclTax
          formattedShippingAmountInclTax
        }
      }
    response: |
      {
        "data": {
            "cart": {
                "id": "4484",
                "_id": 4484,
                "grandTotal": 4500,
                "discountAmount": 0,
                "cartToken": "4484",
                "customerId": 122,
                "channelId": 1,
                "subtotal": 4500,
                "baseSubtotal": 4500,
                "baseDiscountAmount": 0,
                "taxAmount": 0,
                "baseTaxAmount": 0,
                "shippingAmount": 0,
                "baseShippingAmount": 0,
                "baseGrandTotal": 4500,
                "formattedSubtotal": "$4,500.00",
                "formattedDiscountAmount": "$0.00",
                "formattedTaxAmount": "$0.00",
                "formattedShippingAmount": "$0.00",
                "formattedGrandTotal": "$4,500.00",
                "couponCode": null,
                "items": {
                    "totalCount": 1,
                    "pageInfo": {
                        "startCursor": "MA==",
                        "endCursor": "MA==",
                        "hasNextPage": false,
                        "hasPreviousPage": false
                    },
                    "edges": [
                        {
                            "cursor": "MA==",
                            "node": {
                                "id": "5648",
                                "cartId": 4484,
                                "productId": 2394,
                                "name": "Verdant Luxe 2-Seater Velvet Sofa Green",
                                "sku": "sku-234235345346-variant-2",
                                "quantity": 9,
                                "price": 500,
                                "basePrice": 500,
                                "total": 4500,
                                "baseTotal": 4500,
                                "discountAmount": 0,
                                "baseDiscountAmount": 0,
                                "taxAmount": 0,
                                "baseTaxAmount": 0,
                                "type": "simple",
                                "formattedPrice": "$500.00",
                                "formattedTotal": "$4,500.00",
                                "priceInclTax": 500,
                                "basePriceInclTax": 500,
                                "formattedPriceInclTax": "$500.00",
                                "totalInclTax": 4500,
                                "baseTotalInclTax": 4500,
                                "formattedTotalInclTax": "$4,500.00",
                                "productUrlKey": "sku-234235345346-variant-2",
                                "canChangeQty": true
                            }
                        }
                    ]
                },
                "success": null,
                "message": null,
                "sessionToken": null,
                "isGuest": false,
                "itemsQty": 9,
                "itemsCount": 1,
                "haveStockableItems": true,
                "paymentMethod": null,
                "paymentMethodTitle": null,
                "subTotalInclTax": 4500,
                "baseSubTotalInclTax": 4500,
                "formattedSubTotalInclTax": "$4,500.00",
                "taxTotal": 0,
                "formattedTaxTotal": "$0.00",
                "shippingAmountInclTax": 0,
                "baseShippingAmountInclTax": 0,
                "formattedShippingAmountInclTax": "$0.00"
            }
        }
      }
    commonErrors:
      - error: CART_NOT_FOUND
        cause: Cart is empty or no active cart session exists
        solution: Add at least one product to the cart before calling this query
---

# Get the Cart

## About

The `cart` query retrieves the contents and summary information for a customer's shopping cart. Use this query to:

- Display cart previews in sidebars and mini carts
- Render the full shopping cart page
- Calculate cart totals with applied discounts and taxes
- Show line item details and product information
- Track cart state throughout the checkout process
- Sync cart data with external inventory systems

This query returns complete cart information including all items, quantities, prices, and applicable discounts/taxes needed for checkout and order processing.

A cart exists only once a product has been added to it. Reading before that — or after the last item is removed — returns a `Cart not found` error rather than an empty cart, so treat that error as "no cart yet" rather than a failure.

## Arguments

`cart` takes no arguments. The cart is resolved from the authenticated customer, or from the guest cart token sent with the request, so there is no way to read another shopper's cart by id.

## Possible Returns

| Field | Type | Description |
|-------|------|-------------|
| `id` | `ID!` | Cart resource identifier. |
| `_id` | `Int` | Numeric cart id. |
| `cartToken` | `String` | Cart token for guest users. |
| `sessionToken` | `String` | Unique session token for a guest cart. |
| `isGuest` | `Boolean!` | Whether this is a guest cart. |
| `miniCartOfferInfo` | `String` | The offer text the mini cart shows. |
| `miniCartOfferInfoEnabled` | `Boolean` | Whether the store shows that offer text in the mini cart. |
| `customerId` | `Int` | Owning customer id, when the cart belongs to a customer. |
| `channelId` | `Int` | Channel the cart was created in. |
| `items` | `CartItemCursorConnection` | Paginated cart line items. |
| `items.edges.node.id` | `ID!` | Cart line item resource identifier. |
| `items.edges.node.productId` | `Int` | Product id of the line item. |
| `items.edges.node.quantity` | `Int` | Quantity ordered. |
| `items.edges.node.price` | `Float` | Unit price at the time of adding to the cart. |
| `items.edges.node.total` | `Float` | Line total (price × quantity). |
| `items.edges.node.canChangeQty` | `Boolean` | Whether the quantity may still be changed. |
| `itemsCount` | `Int` | Number of line items in the cart. |
| `itemsQty` | `Int` | Total quantity across all line items. |
| `itemsDiscountAmount` | `Float` | Sum of the discount amounts on the cart items. |
| `haveStockableItems` | `Boolean` | Whether the cart holds stockable items. |
| `subtotal` | `Float` | Subtotal before discounts and taxes. |
| `subTotalInclTax` | `Float` | Subtotal including tax. |
| `discountAmount` | `Float` | Total discount applied to the cart. |
| `couponCode` | `String` | Applied coupon code. |
| `taxAmount` | `Float` | Total tax amount. |
| `taxTotal` | `Float` | Tax total. |
| `appliedTaxes` | `Iterable` | Applied taxes, broken down by rate. |
| `shippingAmount` | `Float` | Selected shipping cost. |
| `shippingAmountInclTax` | `Float` | Shipping amount including tax. |
| `shippingDiscountAmount` | `Float` | Discount on the selected shipping rate. |
| `selectedShippingRate` | `String` | Selected shipping rate. |
| `selectedShippingRateTitle` | `String` | Selected shipping rate title. |
| `grandTotal` | `Float` | Grand total (subtotal + tax + shipping − discounts). |
| `paymentMethod` | `String` | Payment method code. |
| `paymentMethodTitle` | `String` | Payment method title. |
| `billingAddress` | `Iterable` | Billing address stored on the cart. |
| `shippingAddress` | `Iterable` | Shipping address stored on the cart. |
| `formattedSubtotal`, `formattedDiscountAmount`, `formattedTaxAmount`, `formattedShippingAmount`, `formattedGrandTotal` | `String` | Totals formatted in the channel currency. |
| `success` | `Boolean` | Whether the cart was read successfully. |
| `message` | `String` | Message describing the result. |

Every `base*` counterpart (`baseSubtotal`, `baseGrandTotal`, `baseShippingAmount` and so on) carries the same amount in the base currency.

