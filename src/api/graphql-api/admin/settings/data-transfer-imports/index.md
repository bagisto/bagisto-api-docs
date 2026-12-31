---
outline: false
examples:
  - id: gql
    title: Index Import
    description: Runs the final indexing stage. The field name follows API Platform naming — clients typically alias it. Runs against an import that has finished linking.
    query: |
      mutation IndexImport($input: indexAdminSettingsDataTransferImportInput!) {
        indexAdminSettingsDataTransferImport(input: $input) {
          adminSettingsDataTransferImport {
            _id
            state
            processedRowsCount
            invalidRowsCount
            errorsCount
          }
        }
      }
    variables: |
      {
        "input": {
          "importId": 12
        }
      }
    response: |
      {
        "data": {
          "indexAdminSettingsDataTransferImport": {
            "adminSettingsDataTransferImport": {
              "_id": 12,
              "state": "indexed",
              "processedRowsCount": 12,
              "invalidRowsCount": 0,
              "errorsCount": 0
            }
          }
        }
      }
---

# Index Import (GraphQL)

Runs the **indexing** stage — the final step. It makes the imported records searchable and visible on the storefront. Runs after [link](./link.md).

> This example runs against an import whose linking has completed. Calling it on an import that has not finished linking returns an error.

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `indexAdminSettingsDataTransferImport` | Mutation | Run the indexing stage (final step) |

## Quirks

- The input takes the import's `importId` only. The `id` field these mutations used to require was dropped in v3.0.0-beta1; sending it is now a validation error.
- Select `_id` for the numeric import id; the payload `id` IRI does not resolve on mutation results.

The example uses an illustrative import. Replace it with an import in your store that has finished linking.

Permission: `settings.data_transfer.imports.edit`.
