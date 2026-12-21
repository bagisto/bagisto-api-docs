---
outline: false
apiType: rest
examples:
  - id: admin-customer-address-delete
    title: Delete Address
    query: |
      curl -X DELETE "https://your-domain.com/api/admin/customers/14/addresses/27" \
        -H "Authorization: Bearer <token>"
    response: |
      { "message": "Address deleted." }
---

# Delete Address

Removes an address from a customer's address book. Returns a confirmation message.

| Endpoint | Method |
|----------|--------|
| `/api/admin/customers/{customer_id}/addresses/{id}` | DELETE |

Same ownership guard as Update — an address whose owner doesn't match the path `customer_id` is rejected with `403`. Permission: `customers.addresses.delete`.

For the address-book overview, see the [Addresses overview](./index.md).
