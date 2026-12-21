---
outline: false
examples:
  - id: gql
    title: Update an RMA Custom Field
    query: |
      mutation UpdateAdminRmaCustomField($input: updateAdminRmaCustomFieldInput!) {
        updateAdminRmaCustomField(input: $input) {
          adminRmaCustomField {
            id
            _id
            code
            label
            type
            isRequired
            position
            inputValidation
            status
            options
            message
            createdAt
            updatedAt
          }
        }
      }
    variables: |
      {
        "input": {
          "id": "/api/admin/rma/custom-fields/4",
          "label": "How should we resolve this?",
          "isRequired": 0,
          "position": 2,
          "status": 1,
          "options": [
            {
              "name": "Refund",
              "value": "refund"
            },
            {
              "name": "Store credit",
              "value": "store_credit"
            }
          ]
        }
      }
    response: |
      {
        "data": {
          "updateAdminRmaCustomField": {
            "adminRmaCustomField": {
              "id": "/api/admin/rma/custom-fields/4",
              "_id": 4,
              "code": "preferred_resolution",
              "label": "How should we resolve this?",
              "type": "select",
              "isRequired": 0,
              "position": 2,
              "inputValidation": null,
              "status": 1,
              "options": [
                {
                  "id": 13,
                  "name": "Refund",
                  "value": "refund"
                },
                {
                  "id": 14,
                  "name": "Store credit",
                  "value": "store_credit"
                }
              ],
              "message": null,
              "createdAt": "2026-07-20T09:00:00+00:00",
              "updatedAt": "2026-07-20T11:00:00+00:00"
            }
          }
        }
      }
---

# Update an RMA Custom Field

Partial update — send only the fields you want to change. Pass the resource IRI as `id`. Permission: `sales.rma.custom-fields.edit`.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `updateAdminRmaCustomField(input:)` | Mutation | Update a RMA custom field |

## Input fields

Input fields are camelCase. `id` is the resource IRI.

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | ID | Yes | Resource IRI of the RMA custom field to update. |
| `label` | string | No | Field label. |
| `is_required` | integer | No | `1`/`0`. |
| `position` | integer | No | Sort order. |
| `status` | integer | No | `1` active / `0` inactive. |
| `options` | array | No | Sending `options` **replaces** the full option set. Each entry `{ name, value }`. |

On the way back, `options` is typed **`Iterable`** — a JSON scalar. Select it as a **bare
field**; `options { id name value }` is a schema error. The returned array carries `id`, `name`
and `value` per entry, as [Get an RMA Custom Field](../queries/get) sets out.
