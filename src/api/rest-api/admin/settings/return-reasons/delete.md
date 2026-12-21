---
outline: false
apiType: rest
examples:
  - id: rest
    title: Delete an RMA Reason
    query: |
      curl -X DELETE "https://your-domain.com/api/admin/rma/reasons/2" -H "Authorization: Bearer <token>"
    response: |
      HTTP/1.1 204 No Content
---

# Delete an RMA Reason

Deletes a RMA reason by its numeric id. Permission: `sales.rma.reasons.delete`.

## Endpoint

```
DELETE /api/admin/rma/reasons/{id}
```

Returns `204 No Content` with an empty body — the status is the confirmation.
