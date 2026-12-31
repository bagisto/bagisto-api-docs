---
outline: false
apiType: rest
examples:
  - id: rest
    title: Delete an RMA Rule
    query: |
      curl -X DELETE "https://your-domain.com/api/admin/rma/rules/3" -H "Authorization: Bearer <token>"
    response: |
      HTTP/1.1 204 No Content
---

# Delete an RMA Rule

Deletes a RMA rule by its numeric id. Permission: `sales.rma.rules.delete`.

## Endpoint

```
DELETE /api/admin/rma/rules/{id}
```

Returns `204 No Content` with an empty body — the status is the confirmation.
