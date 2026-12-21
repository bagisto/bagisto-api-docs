---
outline: false
examples:
  - id: generate
    title: Generate Cart Rule Coupons
    description: Bulk-create several coupon codes from a format, prefix and suffix.
    query: |
      mutation GenerateAdminMarketingCartRuleCoupon(
        $input: generateAdminMarketingCartRuleCouponInput!
      ) {
        generateAdminMarketingCartRuleCoupon(input: $input) {
          adminMarketingCartRuleCoupon {
            cartRuleId
            generated
            coupons
            success
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "cartRuleId": 47,
          "length": 10,
          "format": "alphanumeric",
          "prefix": "SAVE-",
          "suffix": "-2026",
          "couponQty": 3
        }
      }
    response: |
      {
        "data": {
          "generateAdminMarketingCartRuleCoupon": {
            "adminMarketingCartRuleCoupon": {
              "cartRuleId": 47,
              "generated": 3,
              "coupons": [
                {
                  "id": 23,
                  "code": "SAVE-A1B2C3D4E5-2026",
                  "cartRuleId": 47,
                  "expiredAt": "2026-12-31"
                },
                {
                  "id": 24,
                  "code": "SAVE-F6G7H8J9K0-2026",
                  "cartRuleId": 47,
                  "expiredAt": "2026-12-31"
                },
                {
                  "id": 25,
                  "code": "SAVE-L1M2N3P4Q5-2026",
                  "cartRuleId": 47,
                  "expiredAt": "2026-12-31"
                }
              ],
              "success": true,
              "message": "Generated 3 coupon(s) successfully."
            }
          }
        }
      }
---

# Generate Cart Rule Coupons

Bulk-creates several coupon codes in one call — the **Generate Coupons** action on
the admin **Marketing → Promotions → Cart Rules → Coupons** screen.

New here? Read the [Cart Rule Coupons overview](/api/graphql-api/admin/marketing/promotions/cart-rule-coupons/) for what a coupon does and how its fields behave.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `generateAdminMarketingCartRuleCoupon` | Mutation | Generate multiple coupon codes |

## Details

- Requires an admin Bearer token and the `marketing.promotions.cart_rules.create`
  permission.
- Builds `couponQty` codes of the given `length`, each wrapped with the optional
  `prefix` and `suffix`. The response returns the count plus the list of new
  coupons.
- Each new code is a secondary code of the parent cart rule, and inherits the
  rule's usage limits and expiry.

## Input fields

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `cartRuleId` | Int | Yes | Parent cart-rule id |
| `length` | Int | Yes | Random part length, `4`–`30` |
| `format` | String | Yes | `alphabetic`, `alphanumeric`, or `numeric` |
| `prefix` | String | No | Prepended to every code |
| `suffix` | String | No | Appended to every code |
| `couponQty` | Int | Yes | Number of codes to generate, `1`–`100` |

## Response fields

| Field | Type | Notes |
|-------|------|-------|
| `cartRuleId` | Int | Parent cart-rule id |
| `generated` | Int | How many codes were created |
| `coupons` | `Iterable` | The new coupons, as opaque JSON — see below |
| `success` | Boolean | Whether the generation succeeded |
| `message` | String | Human-readable result message |

### `coupons` is a scalar — do not sub-select it

`coupons` is typed **`Iterable`**, a custom scalar, not an object type. Selecting
subfields on it (`coupons { code … }`) is invalid GraphQL and the whole document
is rejected before it runs. Select `coupons` bare and read the JSON the server
returns.

Each entry carries exactly four keys:

| Key | Type | Notes |
|-----|------|-------|
| `id` | Int | The new coupon's numeric id — a plain integer, not an IRI |
| `code` | String | The generated code, including `prefix` and `suffix` |
| `cartRuleId` | Int | Parent cart-rule id |
| `expiredAt` | String | Expiry date inherited from the cart rule, or `null` |

To read a coupon's `usageLimit`, `usagePerCustomer`, `timesUsed`, `type` or
`isPrimary`, fetch it afterwards with the
[list](/api/graphql-api/admin/marketing/promotions/cart-rule-coupons-list) query —
the generate payload does not carry them.
