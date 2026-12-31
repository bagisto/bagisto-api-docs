---
outline: false
examples:
  - id: reset-password
    title: Reset Password
    description: Set a new password with the token from the reset email.
    query: |
      mutation resetCustomerPassword($input: resetCustomerPasswordInput!) {
        resetCustomerPassword(input: $input) {
          customerPassword {
            success
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "token": "a1b2c3d4e5...",
          "email": "john@example.com",
          "password": "NewPassword123!",
          "passwordConfirmation": "NewPassword123!"
        }
      }
    response: |
      {
        "data": {
          "resetCustomerPassword": {
            "customerPassword": {
              "success": true,
              "message": "Your password has been reset."
            }
          }
        }
      }
    commonErrors:
      - error: Validation entry in errors[]
        cause: The token or the email does not match a reset request, or the password and its confirmation differ
        solution: Request a new reset link and send the token from that email.
---

# Reset a Password

Sets a new password for a customer with the token that [Request a Password Reset Link](/api/graphql-api/shop/mutations/forgot-password) emailed. The REST equivalent is [`POST /api/shop/customer/reset-password`](/api/rest-api/shop/customers/reset-password).

## Arguments

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `token` | String | ✅ Yes | The token from the reset link |
| `email` | String | ✅ Yes | The customer's email address |
| `password` | String | ✅ Yes | The new password |
| `passwordConfirmation` | String | ❌ No | The new password again. It must match `password` |

## Response

| Field | Type | Description |
|-------|------|-------------|
| `customerPassword` | resetCustomerPasswordPayloadData | The result of the reset |
| `success` | Boolean | `true` when the password was changed |
| `message` | String | A success or error message |

## Behavior

- The token is single-use. A used or unknown token fails.
- A successful reset ends every login session of the customer, so the customer logs in again with the new password.
- The mutation needs the storefront key and no customer token.

## Next Steps

- [Customer Login](/api/graphql-api/shop/mutations/customer-login) — sign in with the new password
- [Request a Password Reset Link](/api/graphql-api/shop/mutations/forgot-password)
