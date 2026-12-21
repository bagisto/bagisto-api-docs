---
outline: false
apiType: rest
examples:
  - id: rest
    title: Delete a Tax Category
    query: |
      curl -X DELETE "https://your-domain.com/api/admin/settings/tax-categories/1" -H "Authorization: Bearer <token>"
    response: |
      { "message": "Tax category deleted." }
---

# Delete a Tax Category

### Guard

Mirrors monolith `TaxCategoryController::destroy` — refuses with HTTP 400 if any tax_rates are still attached to the category.
