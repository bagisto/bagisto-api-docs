---
outline: false
apiType: rest
examples:
  - id: admin-customer-review-mass-update-status
    title: Mass Update Review Status
    query: |
      curl -X POST "https://your-domain.com/api/admin/customers/reviews/mass-update-status" \
        -H "Authorization: Bearer <token>" \
        -H "Content-Type: application/json" \
        -d '{ "indices": [9, 10], "value": "approved" }'
    response: |
      { "updated": [9, 10], "value": "approved", "message": "Statuses updated." }
---

# Mass Update Review Status

See the [Customer Reviews overview](/api/rest-api/admin/customers/reviews/) for the full feature flow.

| Endpoint | Method |
|----------|--------|
| `/api/admin/customers/reviews/mass-update-status` | POST |

Body: `{ "indices": int[], "value": "pending"|"approved"|"disapproved" }`. `value` is a **string** (unlike Customers where it is `0|1`). Missing `indices` or an invalid `value` → 422. Permission: `customers.reviews.edit`.
