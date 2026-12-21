---
outline: false
apiType: rest
examples:
  - id: rest
    title: Delete an RMA Status
    query: |
      curl -X DELETE "https://your-domain.com/api/admin/rma/statuses/9" -H "Authorization: Bearer <token>"
    response: |
      HTTP/1.1 204 No Content
---

# Delete an RMA Status

Deletes a RMA status by its numeric id. Permission: `sales.rma.statuses.delete`.

## Endpoint

```
DELETE /api/admin/rma/statuses/{id}
```

Only **non-default** statuses can be deleted. Deleting a default (system) status returns a `422` error.

Returns `204 No Content` with an empty body — the status is the confirmation.
