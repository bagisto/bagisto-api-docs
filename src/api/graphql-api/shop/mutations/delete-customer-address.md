---
outline: false
examples:
  - id: delete-customer-address
    title: Delete Customer Address
    description: Delete a customer address.
    query: |
      mutation deleteCustomerAddress($input: deleteCustomerAddressInput!) {
        deleteCustomerAddress(input: $input) {
          customerAddress {
            id
          }
        }
      }
    variables: |
      {
        "input": {
          "addressId": 2858
        }
      }
    response: |
      {
        "data": {
          "deleteCustomerAddress": {
            "customerAddress": {
              "id": "2858"
            }
          }
        }
      }
---

# Delete a Customer Address

Delete a customer address.

## Authentication

 This query requires a valid customer authentication token in the `Authorization` header. Use the [Customer Login API](/api/graphql-api/shop/mutations/customer-login) to retrieve the token.

```
Authorization: Bearer <accessToken>
```

## Arguments

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `addressId` | Int! | ✅ Yes | Address to delete. Mandatory in v3.0.0-beta1 — the schema rejects the mutation without it |

## Response

| Field | Type | Description |
|-------|------|-------------|
| `customerAddress` | deleteCustomerAddressPayloadData | The deleted address |
| `id` | ID | Identifier of the deleted address |

`customerAddress` is typed `deleteCustomerAddressPayloadData`, which declares `id` and nothing else — unlike the create and update mutations, this payload carries no address fields, so `id` is the only selection the schema allows.

## Important Notes

- Address must belong to the authenticated customer
- Default address cannot be deleted without setting a new default
- Addresses used in incomplete orders may be archived instead of deleted

## Error Responses

```json
{
  "errors": {
    "message": "Address not found or does not belong to this customer",
  }
}
```

That message answers an address id that does not exist. An address that belongs to another customer is refused with `You are not authorized to access this resource.` instead; the wording above is only the not-found text.

## Related Documentation

- [Create Customer Address](/api/graphql-api/shop/mutations/create-customer-address)
- [Update Customer Address](/api/graphql-api/shop/mutations/update-customer-address)
- [Get Customer Addresses](/api/graphql-api/shop/queries/get-customer-addresses)
