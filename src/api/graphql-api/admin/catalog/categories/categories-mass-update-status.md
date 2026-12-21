---
outline: false
examples:
  - id: admin-catalog-category-mass-update-status
    title: Mass Update Category Status
    description: Bulk-set the status (enabled or disabled) on a batch of categories.
    query: |
      mutation MassUpdateCategoryStatus($input: massUpdateStatusAdminCategoryInput!) {
        massUpdateStatusAdminCategory(input: $input) {
          adminCategory {
            _id
            updated
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "indices": [12, 18],
          "value": 1
        }
      }
    response: |
      {
        "data": {
          "massUpdateStatusAdminCategory": {
            "adminCategory": {
              "_id": 1,
              "updated": [12, 18],
              "message": "Categories status updated successfully."
            }
          }
        }
      }
---

# Mass Update Category Status (GraphQL)

Sets the same status on several categories in one call. `indices` is the list of category ids; `value` is `1` to enable or `0` to disable them. `updated` is the list of ids whose status was changed.

See the [Categories overview](/api/graphql-api/admin/catalog/categories/) for how this menu works.

## Input

| Field | Type | Notes |
|-------|------|-------|
| `indices` | Iterable | Category ids to update. Declared nullable in the schema; the API rejects a missing or empty list. |
| `value` | Int | `0` to disable, `1` to enable. Declared nullable in the schema; a missing value is rejected. |
