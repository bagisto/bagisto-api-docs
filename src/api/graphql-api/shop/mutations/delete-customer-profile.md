---
outline: false
examples:
  - id: delete-customer-profile
    title: Delete Customer Account
    description: Permanently delete the authenticated customer's account.
    query: |
      mutation deleteCustomerProfile($password: String) {
        deleteCustomerProfile(input: {
          password: $password
        }) {
          customerProfile {
            id
            _id
          }
        }
      }
    variables: |
      {
        "password": "SecurePass@123"
      }
    response: |
      {
        "data": {
          "deleteCustomerProfile": {
            "customerProfile": {
              "id": "1",
              "_id": 1
            }
          }
        }
      }
---

# Delete the Customer Account

Permanently delete the authenticated customer's account and all associated data.

## Authentication

 This query requires a valid customer authentication token in the `Authorization` header. Use the [Customer Login API](/api/graphql-api/shop/mutations/customer-login) to retrieve the token.

```
Authorization: Bearer <accessToken>
```

## Arguments

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `password` | String | ❌ No | The account's current password, confirming the deletion. Required for an account that has one; an account created through [Social Login](/api/graphql-api/shop/mutations/social-login) has no password to confirm. |

The input accepts nothing else. In v2.4.4 this mutation shared the profile-update input and took all 18 profile fields; in v3.0.0-beta1 every one of them but `password` is gone, and sending one is a validation error rather than an ignored field.

## Response

The `customerProfile` key is typed `CustomerProfile` in the schema — the same 18-field type the [`customerProfile`](/api/graphql-api/shop/queries/get-customer-profile) query returns — so every one of its fields is selectable here.

| Field | Type | Description |
|-------|------|-------------|
| `customerProfile` | CustomerProfile | The deleted profile |
| `id` | ID | Identifier of the deleted customer |
| `_id` | Int | Numeric database ID of the deleted customer |

The operation's own description states that it returns the deleted customer's id, so the schema advertises more of the shape than the mutation fills in: select `id` and `_id` and expect the remaining fields of `CustomerProfile` to come back empty.

## Important Notes

⚠️ **This action is permanent and cannot be undone**

When a customer account is deleted:
- All personal information is removed
- Order history is archived (for legal compliance)
- Wishlist items are removed
- Addresses are deleted
- Authentication tokens are invalidated

## Error Responses

```json
{
  "errors": {
    "message": "Invalid or expired token",
  }
}
```

## Related Documentation

- [Update Customer Profile](/api/graphql-api/shop/mutations/update-customer-profile)
- [Customer Logout](/api/graphql-api/shop/mutations/customer-logout)
