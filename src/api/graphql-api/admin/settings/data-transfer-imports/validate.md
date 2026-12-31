---
outline: false
examples:
  - id: gql
    title: Validate Import
    description: Runs the validation pass over the uploaded file. The field name follows API Platform naming — clients typically alias it.
    query: |
      mutation ValidateImport($input: validateAdminSettingsDataTransferImportInput!) {
        validateAdminSettingsDataTransferImport(input: $input) {
          adminSettingsDataTransferImport {
            _id
            state
            isValid
            errorsCount
            invalidRowsCount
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
          "validateAdminSettingsDataTransferImport": {
            "adminSettingsDataTransferImport": {
              "_id": 12,
              "state": "validated",
              "isValid": true,
              "errorsCount": 0,
              "invalidRowsCount": 0
            }
          }
        }
      }
---

# Validate Import (GraphQL)

Runs validation over the uploaded file **without importing any data**. This is the second step of the import lifecycle — run it after the import is created (over REST), before [start](./start.md).

## Operation

| Operation | Type | Purpose |
|-----------|------|---------|
| `validateAdminSettingsDataTransferImport` | Mutation | Validate the uploaded file |

## Quirks

- The input takes the import's `importId` only. The `id` field these mutations used to require was dropped in v3.0.0-beta1; sending it is now a validation error.
- The response carries an `isValid` flag. When `isValid` is `false`, read `errorsCount` / `invalidRowsCount`, or download the error report over REST to see which rows failed.
- Select `_id` for the numeric import id; the payload `id` IRI does not resolve on mutation results.

The example uses an illustrative import. Replace it with an import that exists in your store — use the [`adminSettingsDataTransferImports`](./list.md) query to discover valid ids.

Permission: `settings.data_transfer.imports.edit`.
