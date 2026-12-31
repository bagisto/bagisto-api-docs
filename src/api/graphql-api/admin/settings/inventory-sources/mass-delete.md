---
outline: false
examples:
  - id: admin-inventory-source-mass-delete-gql
    title: Mass Delete Inventory Sources
    description: Delete several inventory sources by numeric id in one call.
    query: |
      mutation MassDeleteAdminSettingsInventorySource($input: massDeleteAdminSettingsInventorySourceInput!) {
        massDeleteAdminSettingsInventorySource(input: $input) {
          adminSettingsInventorySource {
            deleted
            message
          }
        }
      }
    variables: |
      {
        "input": {
          "indices": [64, 65]
        }
      }
    response: |
      {
        "data": {
          "massDeleteAdminSettingsInventorySource": {
            "adminSettingsInventorySource": {
              "deleted": [
                64,
                65
              ],
              "message": "Inventory sources deleted successfully."
            }
          }
        }
      }
---

# Mass Delete Inventory Sources

Deletes several inventory sources by numeric id in one call.

For field meanings and the delete guards, see the [Inventory Sources overview](/api/graphql-api/admin/settings/inventory-sources/).

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `massDeleteAdminSettingsInventorySource(input:)` | Mutation | Delete inventory sources in bulk |

`input.indices` is an array of **numeric** ids. An empty array is rejected (equivalent to HTTP 422 on REST). The same [delete guards](/api/graphql-api/admin/settings/inventory-sources/#delete-guards) apply per id — the batch is refused if it would empty the table or if any id is still referenced by product inventories.

`deleted` is a plain array of the removed numeric ids; `message` is a plain string.

Permission: `settings.inventory_sources.delete`.
