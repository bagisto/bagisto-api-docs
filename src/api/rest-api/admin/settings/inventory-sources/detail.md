---
outline: false
apiType: rest
examples:
  - id: rest
    title: Get an Inventory Source
    query: |
      curl -X GET "https://your-domain.com/api/admin/settings/inventory-sources/1" -H "Authorization: Bearer <token>"
    response: |
      { "id": 1, "code": "default", "name": "Default Warehouse", "description": "Primary", "contactName": "Ops", "contactEmail": "ops@example.com", "contactNumber": "+15551112222", "country": "US", "state": "IL", "city": "Springfield", "street": "742 Evergreen", "postcode": "62704", "latitude": 39.78, "longitude": -89.65, "priority": 1, "status": 1 }
---

# Get an Inventory Source

| Endpoint | Method |
|----------|--------|
| `/api/admin/settings/inventory-sources/{id}` | GET |
