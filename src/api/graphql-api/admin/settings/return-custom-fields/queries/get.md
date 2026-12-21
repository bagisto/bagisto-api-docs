---
outline: false
examples:
  - id: gql
    title: Get an RMA Custom Field
    query: |
      query AdminRmaCustomField($id: ID!) {
        adminRmaCustomField(id: $id) {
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
    variables: |
      {
        "id": "/api/admin/rma/custom-fields/4"
      }
    response: |
      {
        "data": {
          "adminRmaCustomField": {
            "id": "/api/admin/rma/custom-fields/4",
            "_id": 4,
            "code": "preferred_resolution",
            "label": "Preferred resolution",
            "type": "select",
            "isRequired": 1,
            "position": 1,
            "inputValidation": null,
            "status": 1,
            "options": [
              {
                "id": 11,
                "name": "Refund",
                "value": "refund"
              },
              {
                "id": 12,
                "name": "Replacement",
                "value": "replacement"
              }
            ],
            "message": null,
            "createdAt": "2026-07-20T09:00:00+00:00",
            "updatedAt": "2026-07-20T09:00:00+00:00"
          }
        }
      }
---

# Get an RMA Custom Field

Returns a single RMA custom field by its IRI.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `adminRmaCustomField(id: ID!)` | Query | Fetch one RMA custom field |

Pass the resource IRI (`/api/admin/rma/custom-fields/{id}`) as `id`. Select `_id` for the numeric id.

## The options Field

`options` is typed **`Iterable`** — a JSON scalar, not an object list. Select it as a **bare
field**: `options { id name value }` is a schema error, because a scalar takes no sub-selection.
The value comes back as a JSON array whose entries carry:

| Key | Type | Meaning |
|-----|------|---------|
| `id` | Integer | Numeric id of the option row. |
| `name` | String | Label shown to the customer, already translated. |
| `value` | String | Stored value submitted with the return request. |

It is populated only for `select`, `multiselect`, `checkbox` and `radio` fields, and is `null` for
every other type.

For field meanings, see the [menu overview](../).
