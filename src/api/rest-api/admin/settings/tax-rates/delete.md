---
outline: false
apiType: rest
examples:
  - id: rest
    title: Delete a Tax Rate
    query: |
      curl -X DELETE "https://your-domain.com/api/admin/settings/tax-rates/1" -H "Authorization: Bearer <token>"
    response: |
      { "message": "Tax rate deleted." }
---

# Delete a Tax Rate

Tax category pivot cascades automatically. Permission: `settings.taxes.tax_rates.delete`.
