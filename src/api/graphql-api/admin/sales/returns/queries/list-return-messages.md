---
outline: false
examples:
  - id: admin-return-messages-gql
    title: List Return Messages
    description: The conversation messages of an RMA request, newest first.
    query: |
      query AdminReturnMessages($returnId: Int!) {
        adminReturnMessages(returnId: $returnId) {
          _id
          rmaId
          message
          isAdmin
          attachment
          attachmentUrl
          createdAt
        }
      }
    variables: |
      {
        "returnId": 12
      }
    response: |
      {
        "data": {
          "adminReturnMessages": [
            {
              "_id": 90,
              "rmaId": 12,
              "message": "We have received your package.",
              "isAdmin": true,
              "attachment": null,
              "attachmentUrl": null,
              "createdAt": "2026-07-20T11:30:00+00:00"
            },
            {
              "_id": 87,
              "rmaId": 12,
              "message": "The hoodie zipper is broken.",
              "isAdmin": false,
              "attachment": "zipper.jpg",
              "attachmentUrl": "https://example.com/api/admin/rma/messages/87/attachment",
              "createdAt": "2026-07-20T10:20:00+00:00"
            }
          ]
        }
      }
---

# List Return Messages (GraphQL)

Returns the conversation thread of an RMA request, newest first. The `returnId` argument is required. `isAdmin` distinguishes admin replies from customer messages; `attachmentUrl` is the URL of an attached file, `GET /api/admin/rma/messages/{id}/attachment`, which needs an admin token (both `null` when there is no attachment).

The query answers a plain list, not a cursor connection — there is no `edges`, `pageInfo` or `totalCount` to select. Select `_id` for the numeric message id.

See the [Returns overview](/api/graphql-api/admin/sales/returns/) for the conversation flow.

Permission: `sales.rma.requests`.
