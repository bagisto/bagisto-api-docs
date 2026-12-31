---
outline: false
examples:
  - id: upload-customizable-option-file
    title: Upload a File for a Customizable Option
    description: Stage the file for a file-type customizable option and receive the short-lived token that add-to-cart references. Send the file base64-encoded, raw or as a data URI, in the file field.
    query: |
      mutation createCustomizableOptionFile($input: createCustomizableOptionFileInput!) {
        createCustomizableOptionFile(input: $input) {
          customizableOptionFile {
            token
            fileName
            optionId
          }
        }
      }
    variables: |
      {
        "input": {
          "productId": 2977,
          "optionId": 11,
          "fileName": "spec.pdf",
          "file": "JVBERi0xLjQKJeLjz9MKMyAwIG9iago8PC9UeXBl..."
        }
      }
    response: |
      {
        "data": {
          "createCustomizableOptionFile": {
            "customizableOptionFile": {
              "token": "a3f9c1d8e24b47c0b7f6e2a1d9c84b35",
              "fileName": "spec.pdf",
              "optionId": 11
            }
          }
        }
      }
    commonErrors:
      - error: INVALID_FILE
        cause: The file is not valid base64, or its extension is not one the option allows
        solution: Encode the file as base64 and check the option's supported file extensions
      - error: OPTION_NOT_FOUND
        cause: The option id does not belong to the product, or is not a file-type option
        solution: Read the option _id from the product's customizableOptions

  - id: upload-then-add
    title: Add to Cart with the Upload Token
    description: Reference the token returned by createCustomizableOptionFile as the file option's value when adding the product to the cart.
    query: |
      mutation addItemCart($input: addItemCartInput!) {
        addItemCart(input: $input) {
          cart {
            id
            grandTotal
            success
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "productId": 2977,
          "quantity": 1,
          "customizableOptions": {
            "9": [9],
            "10": [12],
            "11": ["a3f9c1d8e24b47c0b7f6e2a1d9c84b35"]
          }
        }
      }
    response: |
      {
        "data": {
          "addItemCart": {
            "cart": {
              "id": "6895",
              "grandTotal": 54,
              "success": true,
              "message": "Product added to cart successfully"
            }
          }
        }
      }

---

# Upload a File for a Customizable Option

A `file`-type customizable option (e.g. "upload your design") needs a binary file, which cannot be sent as part of an add-to-cart call. The upload is therefore a call of its own: `createCustomizableOptionFile` stages the file and returns a short-lived **token**, which you then reference in the GraphQL [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart) mutation.

## The flow

```mermaid
flowchart TD
  read["1. Read option id"]
  up["2. Upload the file"]
  add["3. Add to cart"]
  cart["File in cart"]
  order["File to order"]
  read --> up --> add --> cart --> order
```

1. **Read the option** from the product's `customizableOptions` ([Single Product](/api/graphql-api/shop/queries/get-product)) — a `file`-type option carries its `_id` and the allowed extensions.
2. **Upload the file** — `createCustomizableOptionFile` with `productId`, `optionId` and `file`. Send the file base64-encoded, either raw or as a `data:` URI. It returns a short-lived `token`. The same upload is also available over REST as `POST /api/shop/customizable-option-files` (multipart); see the [REST upload endpoint](/api/rest-api/shop/cart/upload-customizable-file).
3. **Add to cart over GraphQL** — pass the token as that option's value: `customizableOptions: { "11": ["<token>"] }`. The mutation carries only the token string.
4. **Core owns the rest** — the file is stored with the cart, then moved to the order automatically at place-order.

## Arguments

| Argument | Type | Description |
|----------|------|-------------|
| `file` | `String!` | The file, base64-encoded — raw, or as a `data:` URI. |
| `optionId` | `Int!` | The `_id` of the file-type customizable option. |
| `productId` | `Int!` | The `_id` of the product the option belongs to. |
| `fileName` | `String` | Original file name, kept for display on the cart and the order. |
| `clientMutationId` | `String` | Arbitrary string echoed back in the payload. |

## Possible Returns

The payload answers under `customizableOptionFile`.

| Field | Type | Description |
|-------|------|-------------|
| `customizableOptionFile.token` | `String` | Short-lived token. Send it as the option's value on add-to-cart. |
| `customizableOptionFile.fileName` | `String` | The stored file name. |
| `customizableOptionFile.optionId` | `Int` | The option the file was staged against. |
| `customizableOptionFile.id` | `ID!` | Resource identifier of the staged file. |

## Which file formats are allowed?

There is no fixed API list — the **admin sets the allowed extensions per option** (the option's "Supported File Extensions", e.g. `pdf` or `jpg,png,pdf`). Read them from the product's `customizableOptions`; a mismatched extension is rejected at upload.

## Related

- [Add to Cart](/api/graphql-api/shop/mutations/add-to-cart) — reference the token here
- [Single Product](/api/graphql-api/shop/queries/get-product) — read the customizable options
- [REST upload endpoint](/api/rest-api/shop/cart/upload-customizable-file) — the multipart equivalent
