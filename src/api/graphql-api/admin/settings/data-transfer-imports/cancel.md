---
outline: false
examples:
  - id: gql
    title: Cancel Import
    description: Aborts a pending or processing import. The field name follows API Platform naming — clients typically alias it.
    query: |
      mutation CancelImport($input: cancelAdminSettingsDataTransferImportInput!) {
        cancelAdminSettingsDataTransferImport(input: $input) {
          adminSettingsDataTransferImport {
            _id
            state
            message
            success
          }
        }
      }
    variables: |
      {
        "input": {
          "importId": 3
        }
      }
    response: |
      {
        "data": {
          "cancelAdminSettingsDataTransferImport": {
            "adminSettingsDataTransferImport": {
              "_id": 3,
              "state": "cancelled",
              "message": "Import cancelled successfully.",
              "success": true
            }
          }
        }
      }
---

# Cancel Import (GraphQL)

Aborts an import that is still running. Sets its `state` to `cancelled`.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `cancelAdminSettingsDataTransferImport` | Mutation | Cancel a pending/processing import |

### Cancellable states

Only `pending` or `processing` imports can be cancelled. Any other state (e.g. `validated`, `processed`, `completed`, already `cancelled`) is refused with an `errors[]` entry naming the current state.

## Quirks

- The input takes the import's `importId` only. The `id` field these mutations used to require was dropped in v3.0.0-beta1; sending it is now a validation error.
- Select `_id` for the numeric import id; the payload `id` IRI does not resolve on mutation results.

The example uses an illustrative import. Replace it with a pending/processing import in your store — use the [`adminSettingsDataTransferImports`](./list.md) query to discover valid ids.

Permission: `settings.data_transfer.imports.edit`.
