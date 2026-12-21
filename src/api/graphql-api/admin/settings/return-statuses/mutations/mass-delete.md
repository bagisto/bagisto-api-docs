---
outline: false
examples:
  - id: gql
    title: Mass Delete RMA Statuses
    query: |
      mutation MassDeleteAdminRmaStatus($input: massDeleteAdminRmaStatusInput!) {
        massDeleteAdminRmaStatus(input: $input) {
          adminRmaStatus {
            deleted
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "indices": [
            9,
            10
          ]
        }
      }
    response: |
      {
        "data": {
          "massDeleteAdminRmaStatus": {
            "adminRmaStatus": {
              "deleted": [
                9,
                10
              ],
              "message": "Selected RMA statuses deleted successfully."
            }
          }
        }
      }
---

# Mass Delete RMA Statuses

Deletes several RMA statuses in one call. Permission: `sales.rma.statuses.delete`.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `massDeleteAdminRmaStatus(input:)` | Mutation | Delete multiple RMA statuses |

`deleted` is returned as a plain array of the numeric ids that were removed. An empty or missing `indices` list returns a `422` error.

Default (system) statuses in the list are **silently skipped**.

## Input fields

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `indices` | Array | Yes | Non-empty list of numeric ids to delete. |
