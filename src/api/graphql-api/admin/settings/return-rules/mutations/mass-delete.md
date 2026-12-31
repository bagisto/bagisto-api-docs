---
outline: false
examples:
  - id: gql
    title: Mass Delete RMA Rules
    query: |
      mutation MassDeleteAdminRmaRule($input: massDeleteAdminRmaRuleInput!) {
        massDeleteAdminRmaRule(input: $input) {
          adminRmaRule {
            deleted
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "indices": [
            3,
            5
          ]
        }
      }
    response: |
      {
        "data": {
          "massDeleteAdminRmaRule": {
            "adminRmaRule": {
              "deleted": [
                3,
                5
              ],
              "message": "Selected RMA rules deleted successfully."
            }
          }
        }
      }
---

# Mass Delete RMA Rules

Deletes several RMA rules in one call. Permission: `sales.rma.rules.delete`.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `massDeleteAdminRmaRule(input:)` | Mutation | Delete multiple RMA rules |

`deleted` is returned as a plain array of the numeric ids that were removed. An empty or missing `indices` list returns a `422` error.

## Input fields

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `indices` | Array | Yes | Non-empty list of numeric ids to delete. |
