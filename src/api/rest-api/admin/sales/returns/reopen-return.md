---
outline: false
apiType: rest
examples:
  - id: admin-return-reopen
    title: Reopen an RMA Request
    description: Reopen a declined or canceled RMA back to pending when store settings allow it (otherwise 422). Empty body.
    query: |
      curl -X POST "https://your-domain.com/api/admin/rma/requests/12/reopen" \
        -H "Authorization: Bearer <token>" \
        -H "Content-Type: application/json" \
        -d '{}'
    response: |
      {
        "id": 12,
        "orderId": 45,
        "orderIncrementId": "000000045",
        "statusId": 1,
        "statusTitle": "Pending",
        "statusColor": "#FDB022",
        "canReopen": false,
        "availableStatuses": [
          { "id": 2, "title": "Accept" },
          { "id": 3, "title": "Declined" }
        ],
        "messagesCount": 3,
        "updatedAt": "2026-07-20T11:20:00+00:00"
      }
---

# Reopen an RMA Request

Reopens a declined or canceled RMA request back to **Pending**. The `canReopen` flag on the request detail tells you whether reopening is currently possible; when store settings disallow it the endpoint returns `422`.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/rma/requests/{id}/reopen` | POST |

The body is empty (`{}`).

## Permission

`sales.rma.requests`

See the [Returns overview](/api/rest-api/admin/sales/returns/) for the status workflow.
