---
outline: false
apiType: rest
examples:
  - id: admin-settings-currency-detail
    title: Get a Currency
    query: |
      curl -X GET "https://your-domain.com/api/admin/settings/currencies/1" \
        -H "Authorization: Bearer <token>"
    response: |
      { "id": 1, "code": "USD", "name": "US Dollar", "symbol": "$" }
---

# Get a Currency

| Endpoint | Method |
|----------|--------|
| `/api/admin/settings/currencies/{id}` | GET |
