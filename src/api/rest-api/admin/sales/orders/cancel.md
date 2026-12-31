---
outline: false
apiType: rest
examples:
  - id: admin-cancel-order
    title: Cancel an Order
    description: Cancel every cancellable item on an order. Returns the updated `OrderDetail` so the client can refresh the order-view screen without a follow-up GET.
    query: |
      curl -X POST "https://your-domain.com/api/admin/orders/2392/cancel" \
        -H "Authorization: Bearer <token>"
    variables: |
      {}
    response: |
      {
        "id": 2392,
        "incrementId": "1000002392",
        "status": "canceled",
        "grandTotal": 149.99,
        "items": [
          { "id": 42, "sku": "WS-12-S", "qtyOrdered": 1, "qtyCanceled": 1 }
        ]
      }
    commonErrors:
      - error: Closed (422)
        cause: Order is already closed
        solution: Closed orders cannot be canceled — pick a different action
      - error: Fraud (422)
        cause: Order is flagged as fraud
        solution: Resolve the fraud flag before retrying
      - error: Already invoiced / shipped (422)
        cause: The order has been invoiced or shipped, so it can no longer be canceled
        solution: Issue a refund instead of canceling
      - error: Nothing to cancel (422)
        cause: No item has any quantity left to cancel (e.g. already canceled)
        solution: No further cancellation is possible on this order
      - error: No permission (403)
        cause: Admin's role lacks `sales.orders.cancel`
        solution: Grant the role the `sales.orders.cancel` permission
      - error: Not Found (404)
        cause: Unknown order ID
        solution: Verify the order ID
      - error: Unauthorized (401)
        cause: Missing or invalid admin Bearer token
        solution: Send a valid admin access token or API token in the Authorization header. See the Authentication page.
---

# Cancel an Order

Cancels every cancellable item on an order. This is the same action as the
**Cancel** button on the admin order-view screen, with the same eligibility
gates. The response is the full updated order detail, so the client can refresh
the screen without a follow-up GET.

## Endpoint

| Endpoint | Method |
|----------|--------|
| `/api/admin/orders/{id}/cancel` | POST |

The request body is empty — the order is identified by the URL.

## Errors

The endpoint enforces the same 4 eligibility checks the admin panel uses. Each
failure returns **HTTP 422** with the matching message:

| Condition | Lang key | Message |
|-----------|----------|---------|
| Order is `closed` | `bagistoapi::app.admin.order.actions.cancel.closed` | Closed orders cannot be canceled. |
| Order is `fraud`  | `bagistoapi::app.admin.order.actions.cancel.fraud`  | Fraud orders cannot be canceled. |
| Order has invoiced / shipped items (e.g. `processing`) | `bagistoapi::app.admin.order.actions.cancel.already-processed` | This order has already been invoiced or shipped and can no longer be canceled. You can issue a refund instead. |
| No item has any quantity left to cancel | `bagistoapi::app.admin.order.actions.cancel.nothing-to-cancel` | There is nothing to cancel on this order. |

A role without `sales.orders.cancel` is refused with **HTTP 403** and the message `You do not have permission to cancel orders.` (`bagistoapi::app.admin.order.actions.cancel.no-permission`).

### Sample 422 response

```json
{
    "type": "/errors/422",
    "title": "Bad Request",
    "status": 422,
    "detail": "There is nothing to cancel on this order."
}
```
