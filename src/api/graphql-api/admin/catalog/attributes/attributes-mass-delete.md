---
outline: false
examples:
  - id: admin-catalog-attribute-mass-delete
    title: Mass Delete Attributes
    description: Delete a batch of user-defined attributes in one mutation. The whole batch is pre-validated — if any id is a system attribute, nothing is deleted.
    query: |
      mutation MassDeleteAttributes($input: massDeleteAdminAttributeInput!) {
        massDeleteAdminAttribute(input: $input) {
          adminAttribute {
            id
            deleted
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "indices": [24, 31]
        }
      }
    response: |
      {
        "data": {
          "massDeleteAdminAttribute": {
            "adminAttribute": {
              "id": "/api/admin/catalog/attributes/0",
              "deleted": [24, 31],
              "message": "Attributes deleted successfully."
            }
          }
        }
      }
---

# Mass Delete Attributes (GraphQL)

Bulk-deletes a batch of user-defined attributes in a single mutation. `indices` is the list of attribute ids to delete. The batch is pre-validated: if any id belongs to a system attribute (`isUserDefined = 0`), the entire batch is rejected and nothing is deleted. Non-existent ids are silently skipped and do not appear in `deleted`.

See the [Attributes overview](/api/graphql-api/admin/catalog/attributes/) for how attributes, options, and families fit together.

## Input

| Field | Type | Notes |
|-------|------|-------|
| `indices` | Iterable | Attribute ids to delete. Declared nullable in the schema; the API rejects a missing or empty list. |

A batch containing a system attribute returns an `errors[]` entry `System attributes cannot be deleted.` and no row is touched.
