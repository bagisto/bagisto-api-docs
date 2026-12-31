---
outline: false
examples:
  - id: admin-customer-note-create-gql
    title: Add a Note to a Customer
    query: |
      mutation CreateNote($input: createAdminCustomerNoteInput!) {
        createAdminCustomerNote(input: $input) {
          adminCustomerNote {
            _id
            customerId
            note
            customerNotified
            createdAt
          }
        }
      }
    variables: |
      {
        "input": {
          "customerId": 14,
          "note": "Followed up about return RMA-1023",
          "customerNotified": false
        }
      }
    response: |
      {
        "data": {
          "createAdminCustomerNote": {
            "adminCustomerNote": {
              "_id": 5,
              "customerId": 14,
              "note": "Followed up about return RMA-1023",
              "customerNotified": false,
              "createdAt": "2026-05-25 10:00:00"
            }
          }
        }
      }
---

# Add a Note to a Customer (GraphQL)

Appends a note to a customer's timeline. Notes are append-only — each call adds a new row and never overwrites an existing one. Set `customerNotified` to `true` to record that the customer was informed.

The note resource declares only the collection endpoint, so its `id` is an IRI that resolves to nothing — read `_id` for the new note's number.

Permission: `customers.customers.edit`.

See the [Customer Notes overview](/api/graphql-api/admin/customers/) for how notes appear on the customer screen.
