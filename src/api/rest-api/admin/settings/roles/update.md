---
outline: false
apiType: rest
examples:
  - id: rest
    title: Update a Role
    query: |
      curl -X PUT "https://your-domain.com/api/admin/settings/roles/3" -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d '{ "name": "Catalog Manager+", "description": "Updated", "permission_type": "custom", "permissions": ["catalog.products", "catalog.products.edit", "catalog.categories"] }'
    response: |
      { "id": 3, "name": "Catalog Manager+", "permissions": ["catalog.products", "catalog.products.edit", "catalog.categories"] }
---

# Update a Role